import type { SizeAdvice, Verdict } from "@womirror/fit-engine";

/** One answer for the whole product: FITS if some size is proven, NO only if every size fails. */
export function overallVerdict(advice: SizeAdvice | undefined): Verdict {
  if (!advice) return "NOT_SURE";
  if (advice.best) return "FITS";
  const all = Object.values(advice.bySize);
  return all.length > 0 && all.every((r) => r.verdict === "DOES_NOT_FIT")
    ? "DOES_NOT_FIT"
    : "NOT_SURE";
}
