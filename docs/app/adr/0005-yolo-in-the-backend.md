# 0005: YOLO in a Python backend

**Date:** 2026-12-21 · **Status:** accepted by the founder. **Licence question open**

**Context.** The founder chose Python and ready-made YOLO models on a server, instead of building vision from zero.

**Decision.** `apps/vision` runs YOLO26n pose and outline models. It returns joints and an outline. It is used by phones and shop mirrors. If it is away, a MediaPipe model (Apache-2.0) runs in the browser.

**Good:** in our tests its outline was clearly sharper than the browser model's. A scan sends a few small pictures instead of downloading a 10 MB scanner. Easy to change model.
**Bad:** pictures leave her device for a moment, so consent and good hosting matter more. Servers cost money. Needs a connection.

## Licence: must be decided before launch
Ultralytics YOLO is **AGPL-3.0**. If people use it over a network in our closed product, we would likely have to publish our source code. Choices:

1. Buy the Ultralytics Enterprise licence. Ask for a written price.
2. Publish WoMirror's code under AGPL.
3. Change to a model with a free commercial licence. Only `detector.py` changes.
4. Use only the browser model.

**Advice:** build and test with YOLO now. Ask for the price this month. If it is too high, take choice 3.

Do not use IDM-VTON for try-on: its licence is CC BY-NC-SA 4.0, which does not allow commercial use.
