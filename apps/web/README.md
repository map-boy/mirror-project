# Web app

The mirror, body scan, shop and shop desk. One app for phones and for shop mirrors.

- Shop mirror mode: add `?kiosk=1` to the address. Nothing is saved, and everything is wiped after 90 seconds without a touch.
- Shop desk: `#/desk`. A shop signs in with its key.
- Works as an installed app (PWA). The scanner downloads once.
- Tests: `pnpm e2e` from the root.
