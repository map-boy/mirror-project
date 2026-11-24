# Contributing
- One feature = one folder. Small files. Add a README.md to every new folder.
- Branch: feat/<name>, fix/<name>. Commit: Conventional Commits (feat:, fix:, docs:).
- CI must pass: typecheck, lint, tests, build, secret scan.
- All user text goes in packages/i18n/locales. No hardcoded text.
- Any big decision gets an ADR in docs/adr/.