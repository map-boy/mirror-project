---
title: WoMirror vision
sdk: gradio
sdk_version: 6.34.0
python_version: "3.12"
app_file: app.py
pinned: false
license: agpl-3.0
---

# Vision service on Hugging Face

The same service as `apps/vision`, on a private Hugging Face Space.

**Only for tests with your own pictures.** Pictures leave Rwanda. The app says so before each scan.

## Turn it on
1. Make a **read** token: https://huggingface.co/settings/tokens
2. In the top folder, run this and paste the token when it asks:

   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\connect-yolo.ps1
   ```

3. Start `pnpm.cmd dev` again. The app adds the token on your computer. The web page never sees it.

To go back to the browser scanner, delete the two `VISION_` lines in `.env`.

## Good to know
- Free plan: 5 minutes of GPU a day, and the free plan can change. It is not for customers.
- The Space sleeps when unused. The app then uses the browser scanner. Open the Space page to wake it, wait a minute, then reload the app.
- Keep the Space **private**. Without a token it answers 404.
- Pictures stay in memory in our code. We do not control what Hugging Face itself logs.
- Update it: `pip install huggingface_hub`, set `HF_TOKEN` to a **write** token, then `python space/deploy.py <account>/womirror-vision` from `apps/vision`. The script refuses a public Space.
