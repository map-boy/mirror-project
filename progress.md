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

## Next: finish the MVP
- [ ] Real database. Today orders are lost when the server restarts
- [ ] Shop desk: shops add clothes, see orders, change their status
- [ ] She can follow her order and tell us if it really fitted
- [ ] Move a photo from the shop mirror to her phone
- [ ] A way to buy when the fit is not proven. **Today a camera scan proves almost nothing except loose clothes**
- [ ] Outfit-change video and styles
- [ ] One server that runs everything, ready for the internet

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
