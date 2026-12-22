import { describe, expect, it } from "vitest";
import { adviseSize, checkFit, type Body, type Garment } from "./index";

const today = new Date("2026-12-21");
const body: Body = {
  source: "self_tape",
  measuredOn: "2026-12-01",
  cm: { bust: 90, waist: 72, hip: 98, shoulder: 38, inseam: 76 },
};
const dress: Garment = {
  category: "dress",
  cut: "regular",
  stretchPercent: 0,
  toleranceCm: 1,
  cm: { bust: 98, waist: 80, hip: 106, shoulder: 39 },
};
const check = (b: Partial<Body> = {}, g: Partial<Garment> = {}) =>
  checkFit({ ...body, ...b }, { ...dress, ...g }, today);

describe("checkFit", () => {
  it("says FITS when every point passes in the worst case", () => {
    const r = check();
    expect(r.verdict).toBe("FITS");
    expect(r.points.map((p) => p.reason)).toEqual(["ok", "ok", "ok", "ok"]);
  });

  it("one bad point is enough to say DOES_NOT_FIT", () => {
    const r = check({}, { cm: { ...dress.cm, hip: 96 } });
    expect(r.verdict).toBe("DOES_NOT_FIT");
    expect(r.points.find((p) => p.point === "hip")).toMatchObject({
      reason: "too_small",
      easeCm: -2,
    });
  });

  it("rejects clothes that are too big, not only too small", () => {
    const r = check({}, { cm: { ...dress.cm, waist: 95 } });
    expect(r.verdict).toBe("DOES_NOT_FIT");
    expect(r.points.find((p) => p.point === "waist")?.reason).toBe("too_big");
  });

  it("does not guess on a close call", () => {
    const r = check({}, { cm: { ...dress.cm, bust: 95 } });
    expect(r.verdict).toBe("NOT_SURE");
    expect(r.points[0]?.reason).toBe("close_call");
  });

  it.each([
    [2.9, "NOT_SURE"],
    [5.9, "NOT_SURE"],
    [6, "FITS"],
    [12, "FITS"],
    [12.1, "NOT_SURE"],
    [1.9, "DOES_NOT_FIT"],
    [16.1, "DOES_NOT_FIT"],
  ])("bust ease of %s cm gives %s", (ease, verdict) => {
    expect(check({}, { cm: { ...dress.cm, bust: 90 + ease } }).points[0]?.verdict).toBe(verdict);
  });

  it("camera measurements are less exact, so they are harder to pass", () => {
    const cm = { ...dress.cm, bust: 97 };
    expect(check({}, { cm }).verdict).toBe("FITS");
    expect(check({ source: "camera" }, { cm }).verdict).toBe("NOT_SURE");
  });

  it("stretch lets a smaller garment fit, but does not help shoulders", () => {
    const cm = { bust: 88, waist: 71, hip: 97, shoulder: 38 };
    expect(check({}, { cm }).verdict).toBe("DOES_NOT_FIT");
    expect(check({}, { cm, stretchPercent: 20 }).verdict).toBe("FITS");
    expect(check({}, { cm: { ...cm, shoulder: 33 }, stretchPercent: 20 }).points[3]?.reason).toBe(
      "too_small",
    );
  });

  it("uses the tighter waistband rule for bottoms", () => {
    const g = { category: "trousers", cm: { waist: 82, hip: 106, inseam: 76 } } as const;
    expect(check({}, g).points[0]?.reason).toBe("too_big");
    expect(check({}, { ...g, cm: { ...g.cm, waist: 74.5 } }).verdict).toBe("FITS");
  });

  it("missing, wrong or impossible numbers are never FITS", () => {
    expect(check({ cm: { ...body.cm, hip: undefined } }).points[2]?.reason).toBe("missing_body");
    expect(check({}, { cm: { ...dress.cm, hip: undefined } }).points[2]?.reason).toBe(
      "missing_garment",
    );
    for (const bad of [9, 900, NaN, -90]) {
      expect(check({ cm: { ...body.cm, bust: bad } }).verdict).toBe("NOT_SURE");
      expect(check({}, { cm: { ...dress.cm, bust: bad === 9 ? 0 : bad } }).verdict).toBe(
        "NOT_SURE",
      );
    }
  });

  it.each(["2026-08-01", "2027-03-01", "not a date", ""])(
    "does not trust measurements dated %s",
    (measuredOn) => {
      const r = check({ measuredOn });
      expect(r.measurementsTooOld).toBe(true);
      expect(r.verdict).toBe("NOT_SURE");
    },
  );

  it("never says FITS when the true body, within the stated error, would be outside the rules", () => {
    // Sweep every bust from 80 to 110 and re-check with the body moved by the full error.
    for (let bust = 80; bust <= 110; bust += 0.5) {
      if (check({ cm: { ...body.cm, bust } }).verdict !== "FITS") continue;
      for (const shift of [-2, 2]) {
        const ease = 98 - (bust + shift);
        expect(ease).toBeGreaterThanOrEqual(4);
        expect(ease).toBeLessThanOrEqual(14);
      }
    }
  });
});

describe("adviseSize", () => {
  const rest = { category: "dress", cut: "regular", stretchPercent: 0, toleranceCm: 1 } as const;
  const grade = (d: number) => ({
    bust: 98 + d,
    waist: 80 + d,
    hip: 106 + d,
    shoulder: 39 + d / 4,
  });

  it("picks one size", () => {
    const sizes = [-8, -4, 0, 4, 8].map((d, i) => ({ label: `S${i}`, cm: grade(d) }));
    const r = adviseSize(body, rest, sizes, today);
    expect(r.best).toBe("S2");
    expect(r.bySize["S0"]?.verdict).toBe("DOES_NOT_FIT");
  });

  it("prefers the middle of the range when two sizes fit", () => {
    const sizes = [
      { label: "edge", cm: grade(4) },
      { label: "middle", cm: grade(0.5) },
    ];
    expect(adviseSize(body, rest, sizes, today).best).toBe("middle");
  });

  it("returns null instead of the least bad size", () => {
    expect(adviseSize(body, rest, [{ label: "XS", cm: grade(-12) }], today).best).toBeNull();
  });
});
