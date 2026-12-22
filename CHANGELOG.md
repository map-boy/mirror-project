# Changelog
Format: Keep a Changelog. Versioning: SemVer.

## [Unreleased]

### Changed
- One project, one name: WoMirror. One set of documents (ADR 0007).
- Roadmap has dates, gates and a growth plan. README has the five rules and how to change things.

### Fixed
- The shop mirror had a Save button that left her photo on the shop's computer.

### Removed
- The empty Go server, empty app folders, empty device program and duplicate plans from Karibu Mirror.

### Added
- A real database (SQLite), and one server for the app, orders, shop desk and scan pictures.
- Shop desk at `#/desk`: orders, clothes, photos, stock.
- "Try it in the shop" when the fit is not proven. Follow an order. "Did it fit?" after it arrives. A wrong FITS pauses the garment.
- Shop mirror: look to phone with a locked QR code, and measuring with the shop's tape.
- Outfit-change video, styles, front and back camera, and a "does it fit you?" link in every share.
- Founder jobs: `pnpm.cmd cli shop-add`, `shop-new-key`, `numbers`, `backup`.
- Rate limits and a Content-Security-Policy.
- Working app: mirror, photo, video, body scan, strict fit check, demo shop.
- YOLO can run on a private Hugging Face Space, for tests. The consent text says when pictures leave Rwanda.
