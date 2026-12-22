# Progress

The truth about what is done. A box is ticked only when the work is merged **and** tested. Update this file in the same pull request as the work.

**Stage now:** 0, Prove it. See the [roadmap](docs/product/roadmap.md).

## Done
- [x] Mirror, photo, 15 second video, share, save
- [x] Body scan with the camera: front and side, only height is typed
- [x] Strict fit engine: FITS, DOES NOT FIT, NOT PROVEN, with the reason in cm
- [x] Demo shop with orders, cash on delivery
- [x] Shop mirror mode: saves nothing, wipes itself after 90 seconds
- [x] Kinyarwanda, French, English
- [x] YOLO on Hugging Face, for tests only
- [x] Automatic tests on every pull request
- [x] One name, one plan, one set of documents (ADR 0007)
- [x] Real database. Orders stay after a restart ([ADR 0008](docs/adr/0008-sqlite-for-the-pilot.md))
- [x] Shop desk: shops add clothes, see orders, change their status
- [x] She can follow her order and tell us if it really fitted. A wrong FITS pauses the garment
- [x] Not proven: she can ask to try it in the shop ([ADR 0009](docs/adr/0009-not-proven-means-try-in-shop.md))
- [x] A photo or video goes from the shop mirror to her phone, locked ([ADR 0010](docs/adr/0010-mirror-to-phone.md))
- [x] Outfit-change video, four styles, a link in every shared look ([ADR 0011](docs/adr/0011-the-loop-without-a-feed.md))
- [x] One server that runs everything, and counts the success numbers without knowing who

## Known limits
- **A camera scan alone proves almost nothing except loose clothes.** The camera may be 3 cm wrong and the rule is strict. A tape measure proves more. Only the fit trial can change this
- A full scan has never been done by a real person. All scan tests use drawn bodies
- The server has never been on the internet. Phones allow the camera only on an https address
- The demo clothes are invented

## Next: code
- [ ] Put it on a server with https ([how](docs/architecture/run-and-deploy.md))
- [ ] Automatic daily backup, kept somewhere else
- [ ] An alert when the site is down
- [ ] Tell a shop about a new order by WhatsApp or SMS. Today the desk must be open
- [ ] MoMo payment in the app
- [ ] A better scan, using what the fit trial teaches us

## Then: prove it with people
Only people can do these. Code cannot.
- [ ] One full scan by a real person, on a real phone
- [ ] 30 interviews with women in Kigali
- [ ] [Fit trial](docs/product/fit-trial.md) part A: is the scan right?
- [ ] Fit trial part B: is FITS true?
- [ ] Kinyarwanda and French checked by native speakers
- [ ] First real shop signed, its clothes measured

## Decisions the founder must make
- [ ] YOLO licence: buy it, or change model ([ADR 0005](docs/adr/0005-yolo-in-the-backend.md))
- [ ] Where the servers run. In Rwanda, or abroad with NCSA permission
- [ ] Register with NCSA as a data controller
- [ ] A lawyer checks the privacy policy and terms
- [ ] Contact email and phone for customers
- [ ] Turn on private vulnerability reporting (GitHub: Settings, Security)

## Shop mirror hardware
- [ ] QR stickers on normal shop mirrors, 3 shops
- [ ] Real price quotes for every row in [bom.csv](device/hardware/bom.csv)
- [ ] Build one full-length mirror
- [ ] Light test with dark and light skin
- [ ] Power cut test: it must come back alone
- [ ] 8 hours without a crash
