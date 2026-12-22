# 0003: Body data is stored only on her device

**Date:** 2026-12-21 · **Status:** accepted

**Context.** We film women's bodies. One leak ends the company. Rwandan law treats biometric data as sensitive and limits storage abroad.

**Decision.**
- Photos, videos and measurements are saved only on her device.
- Scan pictures may go to our vision server, after she agrees. They stay in memory and are then gone. No disk, no log.
- The server never gets her measurements. An order that contains them is refused.
- A shop mirror saves nothing and wipes itself.

**Good:** there is no database of bodies to steal. Less legal weight.
**Bad:** a new phone means a new scan. We cannot improve the model from user scans. Trial volunteers sign separately for that.

**What would change our mind:** women ask for sync. Then: opt-in and encrypted, so that we cannot read it.
