# 0006: Hugging Face for tests

**Date:** 2026-12-22 · **Status:** accepted by the founder, for tests only

**Context.** The founder's laptop has 2 GB of free disk. The full YOLO install does not fit. We found no ready-made YOLO pose API on Hugging Face.

**Decision.** The same Python service runs on a private Hugging Face Space with free shared GPU (ZeroGPU). The local server adds the token. The browser never sees it. The consent text says that pictures go outside Rwanda.

**Good:** nothing to install, no cost, about 0.4 seconds per picture when awake.
**Bad:** pictures leave Rwanda. 5 minutes of GPU a day. The Space sleeps. Not for customers.

**Before customers use it:** permission from NCSA for data outside Rwanda, a contract with the host, rate limits, and the YOLO licence ([ADR 0005](0005-yolo-in-the-backend.md)). Or host it in Rwanda.
