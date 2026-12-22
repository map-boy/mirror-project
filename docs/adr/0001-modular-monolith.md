# 0001: One repository, modular monolith

**Date:** 2026-12-21 · **Status:** accepted

**Context.** A small team, a new product, rules that will change every week.

**Decision.** One repository. One API with modules inside. Business rules in packages with no screen and no server. TypeScript for the app. Python only for vision (0005).

**Good:** one place to look, one command to test, easy to move code.
**Bad:** two languages to know. Modules stay separate only if we keep the rules. Lint enforces this for the two rule packages.

**What would change our mind:** the signals in [scaling](../architecture/scaling.md).
