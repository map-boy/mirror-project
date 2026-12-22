# Fit engine

Decides FITS, DOES_NOT_FIT or NOT_SURE.

- Compares garment centimetres with body centimetres at every point that matters for that type of garment.
- Adds the measuring error in the worst direction. FITS only if it still passes.
- One failed point means DOES_NOT_FIT. One unknown point means NOT_SURE.
- Too big is also a failure.
- Measurements over 90 days old are not trusted.

It does **not** check sleeve length, dress length, bust shape or comfort. `rules.ts` holds every number. They are **drafts** until the [fit trial](../../docs/app/product/fit-trial.md) is done.
