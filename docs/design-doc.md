# Design doc
Style: modular monolith. One Go API, three web apps, one device package.
Rule: apps -> api -> features -> platform. Features never import each other directly; use interfaces.
Try-on v1: 2D overlay with body/pose landmarks on device or browser (cheap, no per-use fee).
Try-on premium: hosted generative try-on, called only after payment. Cost guard per session.
Offline: device queues uploads and shows local-only photo booth if internet is down.
Data: face photos stored with expiry. Phone number stored hashed where possible.