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

/** For a paused garment: its numbers were wrong for somebody, so they prove nothing to anybody. */
export function distrust(advice: SizeAdvice): SizeAdvice {
  const bySize = Object.fromEntries(
    Object.entries(advice.bySize).map(([label, r]) => [
      label,
      r.verdict === "FITS" ? { ...r, verdict: "NOT_SURE" as const } : r,
    ]),
  );
  return { best: null, bySize };
}

/** The size to show first: the proven one, or else the one with the most good points. */
export function sizeToShow(advice: SizeAdvice | undefined, labels: string[]): string {
  if (!advice) return labels[0] ?? "";
  if (advice.best) return advice.best;
  const good = (label: string) => {
    const r = advice.bySize[label];
    if (!r || r.verdict === "DOES_NOT_FIT") return -1;
    return r.points.filter((p) => p.verdict === "FITS").length;
  };
  return [...labels].sort((a, b) => good(b) - good(a))[0] ?? "";
}
