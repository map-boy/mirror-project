"""Finds one person in a picture: 17 body joints and an outline.

Uses ready-made YOLO models. To change model, write another class with the same `find` method.
LICENCE: Ultralytics YOLO is AGPL-3.0. Read docs/app/adr/0005 before going live.
"""

from dataclasses import dataclass
from typing import Protocol

import numpy as np


@dataclass
class Person:
    joints: np.ndarray  # 17 rows of x, y, confidence. Pixels. COCO order.
    mask: np.ndarray  # True where the person is. Same height and width as the picture.


class Detector(Protocol):
    def find(self, image: np.ndarray) -> Person | None: ...


def overlap(a: np.ndarray, b: np.ndarray) -> float:
    """How much two boxes (x1, y1, x2, y2) cover the same place, 0 to 1."""
    w = min(a[2], b[2]) - max(a[0], b[0])
    h = min(a[3], b[3]) - max(a[1], b[1])
    if w <= 0 or h <= 0:
        return 0.0
    area = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1])
    return float(w * h / (area - w * h))


class YoloDetector:
    def __init__(self, pose: str = "yolo26n-pose.pt", outline: str = "yolo26n-seg.pt") -> None:
        from ultralytics import YOLO, settings  # slow, so tests that do not need it skip it

        settings.update({"sync": False})  # no usage reports to anyone

        self.pose = YOLO(pose)
        self.outline = YOLO(outline)

    def find(self, image: np.ndarray) -> Person | None:
        pose = self.pose.predict(image, verbose=False, conf=0.5)[0]
        outline = self.outline.predict(
            image, verbose=False, conf=0.5, classes=[0], retina_masks=True
        )[0]
        if len(pose.boxes) == 0 or outline.masks is None:
            return None
        # The largest person is the one at the mirror. Match her outline to her joints.
        boxes = pose.boxes.xyxy.cpu().numpy()
        who = int(np.argmax((boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1])))
        shapes = outline.boxes.xyxy.cpu().numpy()
        scores = [overlap(boxes[who], shape) for shape in shapes]
        best = int(np.argmax(scores))
        if scores[best] < 0.6:
            return None
        return Person(
            joints=pose.keypoints.data[who].cpu().numpy(),
            mask=outline.masks.data[best].cpu().numpy() > 0.5,
        )
