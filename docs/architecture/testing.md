# Testing plan

| Level | What | Target |
|---|---|---|
| Unit | Fit engine, body vision, translations, storage | Fit engine 100% of lines. Body vision 95% |
| Integration | API routes with real rules. Vision service with a fake model | 80% of logic overall |
| End to end | Full journeys in Chromium with a fake camera, against the real server, and accessibility | Every story in the PRD |
| Model | Real YOLO on a fixed set of pictures we have rights to | To build, with the fit trial |
| Users | 5 women per round, every 2 weeks, on their own phones | 4 of 5 finish without help |
| Fit truth | [Fit trial](../product/fit-trial.md) | 0 wrong in 149 |

CI stops a merge if a test or a coverage target fails. Never lower a target to pass.

**Not covered yet:** a full scan by a real person, real phones, Safari, slow networks.
