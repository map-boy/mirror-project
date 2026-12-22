# Body vision

Turns a silhouette and body joints into centimetres.

1. Scale comes from her height and the distance from eyes to ankles, so hair and head wraps do not matter.
2. The front view gives widths. The side view gives depths. An oval joins them into bust, waist and hips.
3. Ten steady frames are needed per view. If readings differ by more than 2.5 cm, the scan starts again.
4. A bad pose returns an instruction, never a number.

`calibration.ts` holds every constant. They are **drafts** until the [fit trial](../../docs/app/product/fit-trial.md) is done.
