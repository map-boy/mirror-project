import type { FitResult, Verdict } from "@womirror/fit-engine";
import { expect, it } from "vitest";
import { overallVerdict } from "./overall";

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
