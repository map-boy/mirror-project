# 0002: Fit is proven with centimetres, not pictures

**Date:** 2026-12-21 · **Status:** accepted

**Context.** The founder wants the system to be really strict. AI try-on makes a beautiful picture, but it draws clothes to look right even when the size is wrong.

**Decision.** Fit is decided by comparing garment and body in cm, with the error added in the worst direction. Three answers. No order without FITS.

**Good:** every answer can be explained and tested. Trust.
**Bad:** the check runs on her device, because the server must never get her measurements ([ADR 0003](0003-body-data-stays-with-her.md)). So the server trusts the answer it is told. A person who fakes it cheats only herself. Also: many "not proven" answers at the start, and fewer sales. Shops must measure each garment.

**What would change our mind:** trial data that shows another method is wrong less often.
