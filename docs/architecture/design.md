# Design

## Shape
A modular monolith for the business, plus one Python service for vision. The vision service is separate for one reason: YOLO needs Python. It holds no data and no business rules.

```
her phone / shop mirror / shop desk   (one web app)
              |
        one Node server   ->  one SQLite file
              |
        vision service    (optional; else the browser scans by itself)
```

## From camera to answer
1. The browser takes a small picture, 640 pixels, about 8 times a second at most.
2. **vision** (YOLO) returns 17 joints and an outline.
3. **body-vision** checks the pose. If it is bad, she gets one instruction.
4. Ten good pictures from the front give widths. Ten from the side give depths.
5. An oval joins width and depth into bust, waist and hip. Shoulder and inside leg come from the front.
6. **fit-engine** compares with the garment and adds the worst-case error.

If the vision service is away when she opens the page, a smaller model runs in the browser instead.

## The strict rule
```
ease   = garment - body
error  = measuring error + sewing tolerance
FITS          if  ease - error >= least  and  ease + error <= most
DOES_NOT_FIT  if  ease + error <  least  or   ease - error >  most
NOT_SURE      otherwise, or if any number is missing, odd or over 90 days old
```
One failed point fails the garment.

**What this costs:** with a camera error of 3 cm, tight clothes without stretch will almost never be proven. That is correct today. She can then try it in the shop, or use a tape ([ADR 0009](../adr/0009-not-proven-means-try-in-shop.md)). A better scan, not a softer rule, is how we say yes more often.

## Where new things plug in

| New thing | Where | What stays the same |
|---|---|---|
| Another vision model | New class with `find` in `apps/vision/detector.py` | Everything else |
| New garment type | `packages/fit-engine/src/rules.ts` | Screens and server |
| Bigger database | New `OrderStore` and `CatalogStore` | Routes and rules |
| A new column or table | One entry at the end of `MIGRATIONS` in `apps/api/src/db/open.ts` | Old data |
| A photo or video style | One entry in `apps/web/src/mirror/styles.ts` | Camera and recording |
| Payment (MoMo) | New module in `apps/api/src`, called after `place-order.ts` accepts | Fit rule and stock |
| AI try-on | New screen folder and one provider file | Fit engine. A pretty picture is never proof of fit |
| New language | One JSON file in `packages/i18n` | All screens |
| Native app | New folder in `apps/` | All packages |

## Known limits
- The server cannot check a FITS claim, because it never gets her body data. A person could cheat only herself. A false "it did not fit" can pause a garment, until the shop measures it again.
- Loose clothes make the outline bigger. The scan text asks for thin clothes. A clothing check is future work.
- Height is typed by her. A wrong height makes every number wrong.
