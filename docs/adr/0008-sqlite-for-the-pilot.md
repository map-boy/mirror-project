# 0008: SQLite for the pilot, one server

**Date:** 2026-12-22 · **Status:** accepted. Changes the "one Postgres" line of the first scaling plan

**Context.** Orders were kept in memory and lost on restart. The plan said Postgres. But the pilot is 10 to 15 shops and a few hundred orders, and it must run on a small laptop with nothing extra to install.

**Decision.** One SQLite file, using the version inside Node.js. One server gives out the web app, the catalog, orders and the shop desk, and passes scan pictures to the vision service. Storage stays behind two interfaces, `CatalogStore` and `OrderStore`.

**Good:** nothing to install, nothing to pay, one file to back up (`pnpm.cmd cli backup`). An order and its stock change together or not at all.
**Bad:** only one server can run at a time. Node still calls its SQLite "experimental", so we lock the Node version and test every upgrade. Backups are our own job.

**What would change our mind:** more traffic than one server can carry, a need for two servers, or a host with no lasting disk. Then: write the same two interfaces for Postgres. Routes, rules and screens stay the same.
