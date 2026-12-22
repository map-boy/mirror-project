/**
 * All numbers the fit engine uses live in this file, so they can be reviewed and calibrated.
 *
 * STATUS: starting values chosen by the team. They are NOT yet validated on real women.
 * See docs/app/product/fit-trial.md. Change a number here => bump RULES_VERSION and add a test.
 */
export const RULES_VERSION = "2026.12-draft";

export const POINTS = ["bust", "waist", "hip", "shoulder", "inseam"] as const;
export type Point = (typeof POINTS)[number];

export const CATEGORIES = ["dress", "top", "skirt", "trousers"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CUTS = ["slim", "regular", "loose"] as const;
export type Cut = (typeof CUTS)[number];

/** Who or what measured the body. Error in cm, plus or minus. */
export const SOURCE_ERROR_CM = {
  shop_tape: 0.5,
  self_tape: 1,
  camera: 3,
} as const;
export type MeasurementSource = keyof typeof SOURCE_ERROR_CM;

/** Bodies change. Older measurements cannot give a FITS. */
export const MAX_MEASUREMENT_AGE_DAYS = 90;

/** Only part of the stated stretch is usable before cloth pulls and looks tight. */
export const USABLE_STRETCH = 0.5;

/** Points that must all pass before a garment of this category can be called FITS. */
export const REQUIRED_POINTS: Record<Category, readonly Point[]> = {
  dress: ["bust", "waist", "hip", "shoulder"],
  top: ["bust", "waist", "shoulder"],
  skirt: ["waist", "hip"],
  trousers: ["waist", "hip", "inseam"],
};

/** Points measured around the body. Stretch only helps these. */
export const CIRCUMFERENCES: readonly Point[] = ["bust", "waist", "hip"];

/** Allowed ease in cm: garment minus body, [least, most]. */
export const EASE_CM: Record<Cut, Record<Point, readonly [number, number]>> = {
  slim: { bust: [1, 8], waist: [1, 8], hip: [1, 8], shoulder: [-1.5, 2.5], inseam: [-4, 4] },
  regular: { bust: [4, 14], waist: [2, 14], hip: [3, 14], shoulder: [-1.5, 3.5], inseam: [-4, 4] },
  loose: { bust: [8, 30], waist: [4, 36], hip: [6, 34], shoulder: [-1, 10], inseam: [-6, 5] },
};

/** Bottoms are held up by the waistband, so the waist range is tighter for them. */
export const WAISTBAND_EASE_CM: readonly [number, number] = [0, 5];

/** Values outside these limits are typing mistakes, not bodies. */
export const PLAUSIBLE_CM: Record<Point, readonly [number, number]> = {
  bust: [60, 180],
  waist: [45, 180],
  hip: [60, 200],
  shoulder: [28, 60],
  inseam: [50, 100],
};
