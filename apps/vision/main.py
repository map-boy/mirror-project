"""WoMirror vision service. One picture in, body joints and outline out.

Privacy rules, kept by tests:
- Pictures live in memory only. Nothing is written to disk or to the log.
- It does not know who she is, and it does not work out her measurements. Her device does that.
"""

import base64
import os
from contextlib import asynccontextmanager
from threading import Lock

import cv2
import numpy as np
from fastapi import FastAPI, HTTPException, Request
from starlette.concurrency import run_in_threadpool

from detector import Detector, YoloDetector

MAX_BYTES = 1_000_000
MAX_SIDE = 1280


def create_app(detector: Detector | None = None, abroad: bool = False) -> FastAPI:
    state: dict[str, Detector] = {}
    if detector:
        state["detector"] = detector
    lock = Lock()  # the models are not safe to use from two threads at once

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        if "detector" not in state:
            state["detector"] = YoloDetector(
                os.getenv("YOLO_POSE_MODEL") or "yolo26n-pose.pt",
                os.getenv("YOLO_OUTLINE_MODEL") or "yolo26n-seg.pt",
            )
        yield

    app = FastAPI(title="WoMirror vision", lifespan=lifespan, docs_url=None, redoc_url=None)

    def look(data: bytes) -> dict:
        image = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR) if data else None
        if image is None:
            raise HTTPException(400, "not_a_picture")
        height, width = image.shape[:2]
        if max(height, width) > MAX_SIDE:
            raise HTTPException(413, "too_large")
        with lock:
            person = state["detector"].find(image)
        if person is None:
            return {"person": None}
        _, png = cv2.imencode(".png", person.mask.astype(np.uint8) * 255)
        return {
            "person": {
                "joints": [
                    {"x": float(x / width), "y": float(y / height), "visibility": float(c)}
                    for x, y, c in person.joints
                ],
                "mask": base64.b64encode(png.tobytes()).decode(),
            }
        }

    @app.get("/vision-api/health")
    def health() -> dict:
        # "abroad" makes the app say so in the consent text.
        return {"ok": True, "abroad": abroad}

    @app.post("/vision-api/read")
    async def read(request: Request) -> dict:
        if request.headers.get("content-type") != "image/jpeg":
            raise HTTPException(415, "send_jpeg")
        data = bytearray()
        async for chunk in request.stream():
            data += chunk
            if len(data) > MAX_BYTES:
                raise HTTPException(413, "too_large")
        return await run_in_threadpool(look, bytes(data))

    return app


app = create_app()
