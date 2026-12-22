import {
  CIRCUMFERENCES,
  EASE_CM,
  MAX_MEASUREMENT_AGE_DAYS,
  PLAUSIBLE_CM,
  REQUIRED_POINTS,
  RULES_VERSION,
  SOURCE_ERROR_CM,
  USABLE_STRETCH,
  WAISTBAND_EASE_CM,
  type Category,
  type Cut,
  type MeasurementSource,
  type Point,
} from "./rules";

export type Verdict = "FITS" | "DOES_NOT_FIT" | "NOT_SURE";

export interface Body {
  source: MeasurementSource;
  /** ISO date, for example 2026-12-21. */
  measuredOn: string;
  cm: Partial<Record<Point, number>>;
}

export interface Garment {
  category: Category;
  cut: Cut;
  /** 0 for woven cloth with no stretch, 20 for a typical jersey. */
  stretchPercent: number;
  /** How far a real piece may differ from the size chart, in cm. */
  toleranceCm: number;
  /** Measured on the garment itself. Circumferences are the full way round. */
  cm: Partial<Record<Point, number>>;
}

export type PointReason =
  "ok" | "too_small" | "too_big" | "close_call" | "missing_body" | "missing_garment" | "bad_value";

export interface PointResult {
  point: Point;
  verdict: Verdict;
  reason: PointReason;
  /** Garment minus body. Absent when a number is missing or not plausible. */
  easeCm?: number;
}

export interface FitResult {
  verdict: Verdict;
  points: PointResult[];
  measurementsTooOld: boolean;
  rulesVersion: string;
}

const DAY_MS = 86_400_000;

function allowedEase(garment: Garment, point: Point, garmentCm: number): readonly [number, number] {
  const isBottom = garment.category === "skirt" || garment.category === "trousers";
  const [least, most] =
    isBottom && point === "waist" ? WAISTBAND_EASE_CM : EASE_CM[garment.cut][point];
  if (!CIRCUMFERENCES.includes(point)) return [least, most];
  return [least - garmentCm * (garment.stretchPercent / 100) * USABLE_STRETCH, most];
}

function isPlausible(point: Point, cm: number): boolean {
  const [low, high] = PLAUSIBLE_CM[point];
  return cm >= low && cm <= high; // NaN fails both comparisons
}

function checkPoint(body: Body, garment: Garment, point: Point): PointResult {
  const bodyCm = body.cm[point];
  const garmentCm = garment.cm[point];
  if (bodyCm === undefined) return { point, verdict: "NOT_SURE", reason: "missing_body" };
  if (garmentCm === undefined) return { point, verdict: "NOT_SURE", reason: "missing_garment" };
  if (!isPlausible(point, bodyCm) || !(garmentCm > 0 && garmentCm < 400)) {
    return { point, verdict: "NOT_SURE", reason: "bad_value" };
  }

  const ease = garmentCm - bodyCm;
  const easeCm = Math.round(ease * 10) / 10;
  // Worst case: both errors push the same way. This is what makes the check strict.
  // Errors are stated for a full circle. Flat distances (shoulder, inside leg) carry half.
  const share = CIRCUMFERENCES.includes(point) ? 1 : 0.5;
  const error = (SOURCE_ERROR_CM[body.source] + garment.toleranceCm) * share;
  const [least, most] = allowedEase(garment, point, garmentCm);

  if (ease + error < least) return { point, verdict: "DOES_NOT_FIT", reason: "too_small", easeCm };
  if (ease - error > most) return { point, verdict: "DOES_NOT_FIT", reason: "too_big", easeCm };
  if (ease - error >= least && ease + error <= most) {
    return { point, verdict: "FITS", reason: "ok", easeCm };
  }
  return { point, verdict: "NOT_SURE", reason: "close_call", easeCm };
}

/**
 * Strict fit check. FITS is returned only when every required point passes even in the worst
 * case of the measuring error. Anything unproven is NOT_SURE, never FITS.
 */
export function checkFit(body: Body, garment: Garment, today: Date = new Date()): FitResult {
  const points = REQUIRED_POINTS[garment.category].map((p) => checkPoint(body, garment, p));
  const ageDays = (today.getTime() - new Date(body.measuredOn).getTime()) / DAY_MS;
  // A missing or future date (NaN, or more than a day ahead for time zones) is not trusted.
  const measurementsTooOld = !(ageDays >= -1 && ageDays <= MAX_MEASUREMENT_AGE_DAYS);

  let verdict: Verdict = "FITS";
  if (measurementsTooOld || points.some((p) => p.verdict === "NOT_SURE")) verdict = "NOT_SURE";
  if (!measurementsTooOld && points.some((p) => p.verdict === "DOES_NOT_FIT")) {
    verdict = "DOES_NOT_FIT";
  }
  return { verdict, points, measurementsTooOld, rulesVersion: RULES_VERSION };
}

export interface SizeOption {
  label: string;
  cm: Garment["cm"];
}

export interface SizeAdvice {
  /** The one size to buy, or null. Never a guess. */
  best: string | null;
  bySize: Record<string, FitResult>;
}

/** Checks every size. If several fit, picks the one closest to the middle of the allowed ease. */
export function adviseSize(
  body: Body,
  garment: Omit<Garment, "cm">,
  sizes: readonly SizeOption[],
  today: Date = new Date(),
): SizeAdvice {
  const bySize: Record<string, FitResult> = {};
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const size of sizes) {
    const full = { ...garment, cm: size.cm };
    const result = checkFit(body, full, today);
    bySize[size.label] = result;
    if (result.verdict !== "FITS") continue;
    const distance = result.points.reduce((sum, { point, easeCm = 0 }) => {
      const [least, most] = allowedEase(full, point, size.cm[point] ?? 0);
      return sum + Math.abs(easeCm - (least + most) / 2) / (most - least);
    }, 0);
    if (distance < bestDistance) {
      best = size.label;
      bestDistance = distance;
    }
  }
  return { best, bySize };
}
