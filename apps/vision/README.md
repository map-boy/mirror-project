# Vision service (Python, YOLO)

One picture in. Body joints and outline out. The heavy work is done by ready-made YOLO models.

```powershell
cd apps\vision
py -m venv .venv
.venv\Scripts\python -m pip install -r requirements-yolo.txt
.venv\Scripts\python -m uvicorn main:app --port 8001 --no-access-log
```

The first start downloads two small models (about 15 MB). Then run `pnpm dev` in another window. The app finds the service by itself. If it is not running, the app uses the scanner inside the browser.

**No space on your computer?** Run it on Hugging Face, for tests only: [space/README.md](space/README.md).

**Rules**
- Pictures stay in memory. Nothing is saved or logged. A test checks this.
- It does not work out measurements. Her own device does, in `packages/body-vision`.
- **Licence:** Ultralytics YOLO is AGPL-3.0. Decide this before launch: [ADR 0005](../../docs/app/adr/0005-yolo-in-the-backend.md).
- Not yet built: login or rate limits. Do not put this on the public internet before they exist.

Tests, no YOLO needed: `pip install -r requirements-dev.txt`, then `pytest`.
