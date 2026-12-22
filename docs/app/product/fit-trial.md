# Fit trial

**Nothing is sold on a camera scan until this passes.** Today the geometry is tested on drawn bodies of known size. That proves the maths, not the accuracy on real women.

## Part A: is the scan right?

1. Invite about 200 women, 18 and over. Mix body sizes, skin tones, heights, hair and head wraps. Pay each one fairly. Get written consent.
2. Trained staff measure each woman twice by hand, following ISO 8559-1. This is the only place we use a tape: a camera needs a truth to be compared with.
3. Each woman scans twice, in thin clothes.
4. Set `calibration.ts` from half of the women. Judge it on the **other half**.

**Pass:** 95% of scan errors are inside 3 cm for bust, waist and hip, and inside 1.5 cm for shoulder and inside leg. These are the errors that the fit engine assumes. If the scan is worse, raise the assumed error. Never hide it.

**Fairness:** no size, skin-tone or height group may do clearly worse than the rest.

## Part B: is FITS true?

1. Each woman tries on real garments. The engine has answered before, in secret.
2. The woman and a tailor each judge the fit without seeing the answer. If they disagree, it counts as not fitting.
3. Count only one FITS answer per woman, so the results are independent.

**Pass:** 0 wrong in 149 FITS answers. Then we can say with 95% confidence that wrong FITS are under 2% (0.98^149 = 0.049). One wrong answer means: find the cause, fix it, and test on new women.

Also record how often the engine says NOT_SURE. A check that never says yes is safe but useless. Goal: at least one proven size for half of the garments a woman likes.

## Data rules
Use numbers, not names. Keep pictures only if she signs for that separately. Delete raw pictures when the trial ends. Get ethics advice if results will be published.
