import type { FitResult, Verdict } from "@womirror/fit-engine";
import { expect, it } from "vitest";
import { distrust, overallVerdict, sizeToShow } from "./overall";

const result = (verdict: Verdict): FitResult => ({
  verdict,
  points: [],
  measurementsTooOld: false,
  rulesVersion: "test",
});

it("never turns doubt into a yes or a no", () => {
  expect(overallVerdict(undefined)).toBe("NOT_SURE");
  expect(overallVerdict({ best: null, bySize: {} })).toBe("NOT_SURE");
  const bySize = { S: result("DOES_NOT_FIT"), M: result("NOT_SURE") };
  expect(overallVerdict({ best: null, bySize })).toBe("NOT_SURE");
  expect(overallVerdict({ best: null, bySize: { S: bySize.S } })).toBe("DOES_NOT_FIT");
  expect(overallVerdict({ best: "M", bySize: { M: result("FITS") } })).toBe("FITS");
});

it("believes nothing about a paused garment, except that it does not fit", () => {
  const advice = { best: "M", bySize: { S: result("DOES_NOT_FIT"), M: result("FITS") } };
  const doubt = distrust(advice);
  expect(overallVerdict(doubt)).toBe("NOT_SURE");
  expect(doubt.bySize["S"]?.verdict).toBe("DOES_NOT_FIT");
});

it("shows the proven size first, then the most promising one, never one that fails", () => {
  const good = { point: "hip", verdict: "FITS", reason: "ok" } as const;
  const bySize = {
    S: result("DOES_NOT_FIT"),
    M: result("NOT_SURE"),
    L: { ...result("NOT_SURE"), points: [good] },
  };
  expect(sizeToShow({ best: null, bySize }, ["S", "M", "L"])).toBe("L");
  expect(sizeToShow({ best: "M", bySize }, ["S", "M", "L"])).toBe("M");
  expect(sizeToShow(undefined, ["S", "M"])).toBe("S");
});
