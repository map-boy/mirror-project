# Mirror

Live mirror, photo, 15 second video with outfit change, styles, and shop mirror (kiosk) mode.

- `capture.ts` never uses the network. `styles.ts` holds the styles: add one there and it works live and in the file.
- A style may never change her body, face or skin ([ADR 0011](../../../../docs/adr/0011-the-loop-without-a-feed.md)).
- On a shop mirror there is no Save and no Share. Her look goes to her phone, locked.
