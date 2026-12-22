/**
 * Numbers that turn a silhouette into centimetres.
 *
 * STATUS: draft. They come from general body proportions, not from our own data.
 * The fit trial (docs/app/product/fit-trial.md) must replace them before anyone buys on a camera scan.
 */
export const CALIBRATION_VERSION = "2026.12-draft";

/** Eye to ankle bone as a share of full height. Used for scale, so hair and wraps do not matter. */
export const EYE_TO_ANKLE = 0.897;

/** Heights on the torso: 0 is the shoulder joints, 1 is the hip joints. */
export const LEVELS = {
  bust: 0.34,
  waist: [0.5, 0.85], // narrowest place in this band
  hip: [0.9, 1.35], // widest place in this band
} as const;

/** Pose models mark the shoulder joint. The bone tip that tailors use is further out. */
export const SHOULDER_JOINT_TO_BONE = 1.12;

/** Correction for bodies not being perfect ovals. 1 means none yet. */
export const OVAL_CORRECTION = { bust: 1, waist: 1, hip: 1 } as const;

/** Repeat readings that differ by more than this are thrown away and the scan starts again. */
export const MAX_SPREAD_CM = 2.5;

/** Good frames needed for each view. The middle value is used. */
export const FRAMES_PER_VIEW = 10;
