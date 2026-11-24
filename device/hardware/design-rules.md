# Design rules (read before building)
All prices are ESTIMATES until you get real quotes. Mark every row in bom.csv with a real source.

## Optics
- Two-way mirror: about 30% reflect / 70% pass. Display must be bright (400+ nit) or it looks dull.
- When the screen is off the glass is a normal mirror. When the screen is on the screen wins.
- Try-on uses the camera video shown on screen. The optical reflection shifts with eye position, so overlays cannot line up on it.

## Camera
- Portrait orientation, chest height (about 1.2 m), person stands 1.5 to 2.5 m away, full body in frame.
- Fixed exposure and white balance when possible. Test with dark and light skin tones.

## Lighting (most important for quality)
- Soft diffused LED around the frame, CRI 90+, 4000-5000K, dimmable.
- Bad light ruins AI results and skin tone. Test lighting before testing AI.

## Power and network
- Rwanda power cuts happen: UPS or 12V battery gives 30+ minutes and clean shutdown.
- 4G router with SIM. If internet drops: photo booth keeps working locally, uploads wait in the queue.

## Security and vandalism
- Locked enclosure, hidden cables, tamper screw heads, mount to wall or heavy base.
- Kiosk mode only: no desktop, no browser bar, auto restart on crash.
- Per-device key. Heartbeat every minute to the API.

## Payments at the mirror
- QR code or phone number entry on screen, MoMo/Airtel push, confirm, then print or send. No cash handling by the mirror.