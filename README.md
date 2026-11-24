# Mirror Project (working name: Karibu Mirror)

Smart mirrors for shops in Rwanda. Women (and everyone) try on clothes, get photos, and get style advice.
Mirrors connect many shops so people see good quality items. Linked to the Karibu Fit online shop.

## 3 products (one platform)
| Code | Product | Who pays | Hardware |
|------|---------|----------|----------|
| A | Photo Booth Mirror - wear clothes, mirror takes photo | Customer pays per photo (MoMo/Airtel) | Kiosk or small mirror |
| B | Try-On Mirror - simulate clothes from connected shops | Shops pay commission or listing fee | Kiosk, small mirror, or phone |
| C | Glow Advisor - colors, makeup, hair, outfit match | Brands sponsor looks | Any |

## Hardware tiers (cheap first)
1. Phone web app ("pocket mirror") - no hardware, start here
2. Small countertop mirror - tablet + mirror film + stand
3. Large kiosk - one-way mirror + monitor + mini PC

## Layout
See docs/design-doc.md. Every folder has a README.md with its purpose.

## MVP launch checklist
- [ ] 1 shop signed
- [ ] Photo Booth works offline-first on one mirror
- [ ] MoMo payment tested with real small amount
- [ ] Photo delivered by WhatsApp or QR link
- [ ] Consent screen in rw/en/fr
- [ ] Photos auto-deleted on schedule
- [ ] Privacy policy and terms published
- [ ] 10 real users tested
- [ ] Error tracking live
- [ ] Backup plan if internet is down