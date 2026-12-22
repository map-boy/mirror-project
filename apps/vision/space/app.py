"""Runs the same vision service on Hugging Face (ZeroGPU). For tests with your own pictures only.

Pictures use our own address, /vision-api/read. Not a Gradio upload: Gradio saves those to disk.
"""

import gradio as gr
import numpy as np
import spaces  # must come before anything that loads torch

from detector import Person, YoloDetector
from main import create_app

yolo = YoloDetector()


@spaces.GPU(duration=10)
def find_on_gpu(image: np.ndarray) -> Person | None:
    return yolo.find(image)


class SpaceDetector:
    def find(self, image: np.ndarray) -> Person | None:
        return find_on_gpu(image)


with gr.Blocks(title="WoMirror vision", analytics_enabled=False) as page:
    gr.Markdown("WoMirror vision is running. This page has no upload on purpose.")

if __name__ == "__main__":
    app, _, _ = page.launch(prevent_thread_lock=True, ssr_mode=False, server_name="0.0.0.0")
    vision = create_app(SpaceDetector(), abroad=True)
    ours = [r for r in vision.routes if getattr(r, "path", "").startswith("/vision-api/")]
    app.router.routes[:0] = ours  # before Gradio's catch-all pages
    page.block_thread()
