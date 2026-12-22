import { describe, expect, it } from "vitest";
import {
  canGiveFeedback,
  NEXT_STATUS,
  ORDER_STATUSES,
  productInput,
  type ProductInput,
} from "./index";

const skirt = (over: Partial<ProductInput> = {}): ProductInput => ({
  name: "Skirt",
  category: "skirt",
  cut: "slim",
  color: "#112233",
  priceRwf: 15000,
  stretchPercent: 4,
  version: 0,
  sizes: [
    { label: "S", stock: 1, cm: { waist: 70, hip: 98 } },
    { label: "M", stock: 1, cm: { waist: 74, hip: 102 } },
  ],
  ...over,
});
const problems = (input: ProductInput) =>
  (productInput.safeParse(input).error?.issues ?? []).map(
    (i) => `${i.path.join(".")}: ${i.message}`,
  );

describe("productInput", () => {
  it("accepts a well measured garment", () => expect(problems(skirt())).toEqual([]));

  it("refuses a garment with a missing measurement, because nobody could ever get a FITS", () => {
    const sizes = [{ label: "S", stock: 1, cm: { waist: 70 } }];
    expect(problems(skirt({ sizes }))).toEqual(["sizes.0.cm.hip: missing"]);
  });

  it("catches a flat width typed as the full way round", () => {
    const sizes = [{ label: "S", stock: 1, cm: { waist: 35, hip: 49 } }];
    expect(problems(skirt({ sizes }))).toEqual([
      "sizes.0.cm.waist: not_plausible",
      "sizes.0.cm.hip: not_plausible",
    ]);
  });

  it("catches a larger size with a smaller number, and the same label twice", () => {
    const sizes = [
      { label: "S", stock: 1, cm: { waist: 74, hip: 98 } },
      { label: "S", stock: 1, cm: { waist: 70, hip: 102 } },
    ];
    expect(problems(skirt({ sizes }))).toEqual([
      "sizes.1.label: same_label_twice",
      "sizes.1.cm.waist: smaller_than_size_before",
    ]);
  });

  it("does not let a shop claim a tolerance or huge stretch", () => {
    expect(productInput.safeParse({ ...skirt(), toleranceCm: 0 }).success).toBe(false);
    expect(productInput.safeParse(skirt({ stretchPercent: 80 })).success).toBe(false);
  });
});

describe("order steps", () => {
  it("never leads out of a finished order", () => {
    for (const kind of ["delivery", "try_in_shop"] as const) {
      expect(NEXT_STATUS[kind].cancelled).toEqual([]);
      expect(NEXT_STATUS[kind].returned).toEqual([]);
    }
  });

  it("asks about the fit only when she can know", () => {
    const allowed = (kind: "delivery" | "try_in_shop") =>
      ORDER_STATUSES.filter((s) => canGiveFeedback(kind, s));
    expect(allowed("delivery")).toEqual(["delivered", "returned"]);
    expect(allowed("try_in_shop")).toEqual(["delivered", "returned", "cancelled"]);
  });
});
