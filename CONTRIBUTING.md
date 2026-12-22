# How to change WoMirror

**Before you start:** read the five rules in [README.md](README.md).

## The routine
- Branch: `feat/name`, `fix/name` or `docs/name`. Never work on `main`.
- Commit text: `feat: ...`, `fix: ...`, `docs: ...`
- `pnpm.cmd check` tests types, style, structure, logic and the build. `pnpm.cmd e2e` tests the real app in a browser. CI runs both and blocks the merge if one fails.
- Every folder has a `README.md` that says what it is for.
- Update `progress.md` and `CHANGELOG.md` in the same pull request.

## Recipes

| I want to add | Change this | Also |
|---|---|---|
| A garment type (a jumpsuit) | `packages/fit-engine/src/rules.ts` | Raise `RULES_VERSION`. Add tests. Add a shape in `apps/web/src/shop/Silhouette.tsx` |
| A different fit number | `packages/fit-engine/src/rules.ts` | Raise `RULES_VERSION`. Say which trial data proves the new number. Without data, do not change it |
| A text | `packages/i18n/src`, all three languages | A missing language fails the check |
| A language | One new file in `packages/i18n/src`, and `LOCALES` in `index.ts` | A native speaker reads it |
| A screen | A folder in `apps/web/src` | An end-to-end test and an accessibility scan |
| Something the app sends to the server | `packages/contracts/src/index.ts` first | Body measurements are never allowed there |
| A photo or video style | `apps/web/src/mirror/styles.ts` | It may never change her body, face or skin |
| Something in the database | A new entry at the end of `MIGRATIONS` in `apps/api/src/db/open.ts` | Never edit an old entry. Take a backup before you update the real server |
| Another vision model | A class with `find` in `apps/vision/detector.py` | Check its licence first |

## When to write a decision (ADR)
Write one when you choose something that is hard to undo: a database, a provider, a rule about data, a way to earn money. Copy the shape of the last one in [docs/adr](docs/adr/README.md). Do not rewrite old ones. A new one replaces them.
