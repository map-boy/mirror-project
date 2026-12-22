# ADR 0005: Start from the working app

Status: proposed. Accepted when the founder merges it.
Context: this repo had a strong hardware plan but no working app. WoMirror had a working app.
Decision: copy the app here (apps/web, apps/api, apps/vision and 4 packages). New app work uses TypeScript. Computer vision uses Python with ready-made YOLO. The Go API stays as it is until its features exist in apps/api.
Consequences: one place to work, and real tests from day one. Two API folders for a while. The app is still called WoMirror on screen. Business and finance files were left out because this repo is public.
