import { describe, expect, it } from "vitest";
import { combine, EYE_TO_ANKLE, ovalRound, readFrame, type Frame, type View } from "./index";

/** Draws a simple body whose true size we know, 170 cm tall, then measures it back. */
interface Doll {
  view?: View;
  pxPerCm?: number;
  hairCm?: number;
  armsOut?: boolean;
  legsApart?: boolean;
  bentKnee?: boolean;
  shoulderGapCm?: number;
}
const H = 170;
const TRUE = {
  front: { bust: 32, waist: 26, hip: 36 },
  side: { bust: 24, waist: 19, hip: 25 },
};

function doll({
  view = "front",
  pxPerCm = 3,
  hairCm = 0,
  armsOut = true,
  legsApart = true,
  bentKnee = false,
  shoulderGapCm = view === "front" ? 34 : 4,
}: Doll = {}): Frame {
  const width = 480;
  const height = 640;
  const mask = new Float32Array(width * height);
  const cx = width / 2;
  const ankleY = 600;
  const y = (cmAboveAnkle: number) => ankleY - cmAboveAnkle * pxPerCm;
  const eyeY = y(EYE_TO_ANKLE * H);
  const shoulderY = y(0.779 * H);
  const hipY = y(0.491 * H);
  const torso = hipY - shoulderY;
  const size = TRUE[view];
  const bar = (row: number, left: number, right: number) => {
    // Edge pixels get part values, like a real soft mask.
    for (let c = Math.floor(left) - 1; c <= Math.ceil(right) + 1; c++) {
      const cover = Math.min(c + 0.5, right) - Math.max(c - 0.5, left);
      const i = row * width + c;
      mask[i] = Math.max(mask[i] ?? 0, Math.min(1, Math.max(0, cover)));
    }
  };
  const crotch = 1.25;
  for (let row = Math.round(eyeY - (10 + hairCm) * pxPerCm); row <= ankleY + 5; row++) {
    const level = (row - shoulderY) / torso;
    const w = (cm: number) => (cm * pxPerCm) / 2;
    if (level < 0) bar(row, cx - w(15), cx + w(15));
    else if (level < crotch || !legsApart || view === "side") {
      const half = level < 0.45 ? w(size.bust) : level < 0.88 ? w(size.waist) : w(size.hip);
      bar(row, cx - half, cx + half);
    } else {
      bar(row, cx - w(size.hip), cx - w(4));
      bar(row, cx + w(4), cx + w(size.hip));
    }
    if (view === "front" && level > 0 && level < 1.1) {
      const gap = armsOut ? w(size.bust) + 12 + level * 40 : w(size.bust) - 4;
      bar(row, cx - gap - 20, cx - gap);
      bar(row, cx + gap, cx + gap + 20);
    }
  }
  const landmarks = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.99 }));
  const put = (ids: number[], halfGap: number, py: number) =>
    ids.forEach((id, i) => {
      landmarks[id] = {
        x: (cx + (i ? -halfGap : halfGap)) / width,
        y: py / height,
        visibility: 0.99,
      };
    });
  const arm = armsOut
    ? (l: number) => (size.bust * pxPerCm) / 2 + 22 + l * 40
    : () => (size.bust * pxPerCm) / 2 - 2;
  put([2, 5], 8, eyeY);
  put([11, 12], (shoulderGapCm * pxPerCm) / 2, shoulderY);
  put([13, 14], arm(0.5), shoulderY + torso * 0.5);
  put([15, 16], arm(1), shoulderY + torso);
  put([23, 24], view === "front" ? 25 : 3, hipY);
  const kneeX = bentKnee ? 100 : view === "front" ? 27 : 3;
  put([25, 26], kneeX, (hipY + ankleY) / 2);
  put([27, 28], view === "front" ? 30 : 3, ankleY);
  return { mask, width, height, landmarks };
}

const read = (d: Doll = {}) => readFrame(doll(d), d.view ?? "front", H);
const reading = (d: Doll = {}) => {
  const r = read(d);
  if (!r.ok) throw new Error(r.issue);
  return r.reading;
};
const issue = (d: Doll) => {
  const r = read(d);
  return r.ok ? "ok" : r.issue;
};

describe("readFrame", () => {
  it.each(["front", "side"] as const)("recovers the true size of a known body, %s view", (view) => {
    const r = reading({ view });
    for (const key of ["bust", "waist", "hip"] as const) {
      expect(Math.abs(r[key] - TRUE[view][key]), key).toBeLessThan(0.5);
    }
  });

  it("gives the same answer near and far", () => {
    const near = reading({ pxPerCm: 3.4 });
    const far = reading({ pxPerCm: 2.2 });
    expect(Math.abs(near.hip - far.hip)).toBeLessThan(0.7);
  });

  it("is not fooled by tall hair or a head wrap", () => {
    expect(reading({ hairCm: 15, pxPerCm: 2.8 }).waist).toBeCloseTo(
      reading({ pxPerCm: 2.8 }).waist,
      5,
    );
  });

  it("measures the inside leg from where the legs part", () => {
    const expected = (0.491 - 0.25 * (0.779 - 0.491)) * H;
    expect(Math.abs((reading().inseam ?? 0) - expected)).toBeLessThan(1);
  });

  it("tells her what to fix instead of guessing", () => {
    expect(issue({ armsOut: false })).toBe("arms_out");
    expect(issue({ legsApart: false })).toBe("feet_apart");
    expect(issue({ bentKnee: true })).toBe("stand_straight");
    expect(issue({ pxPerCm: 1.5 })).toBe("too_far");
    expect(issue({ shoulderGapCm: 10 })).toBe("turn_front");
    expect(issue({ view: "side", shoulderGapCm: 34 })).toBe("turn_side");
  });

  it("refuses when feet or face are out of the picture", () => {
    const frame = doll();
    const landmarks = frame.landmarks.map((p, i) => (i === 27 ? { ...p, y: 1.05 } : p));
    expect(readFrame({ ...frame, landmarks }, "front", H)).toEqual({
      ok: false,
      issue: "not_visible",
    });
    expect(readFrame({ ...frame, landmarks: [] }, "side", H)).toEqual({
      ok: false,
      issue: "not_visible",
    });
  });

  it("refuses when the mask touches the edge or is empty at the side", () => {
    for (const fill of [0, 1]) {
      const frame = { ...doll({ view: "side" }), mask: new Float32Array(480 * 640).fill(fill) };
      expect(readFrame(frame, "side", H).ok).toBe(false);
    }
  });
});

describe("combine", () => {
  const front = reading();
  const side = reading({ view: "side" });

  it("turns width and depth into the distance round the body", () => {
    expect(ovalRound(20, 20)).toBeCloseTo(Math.PI * 20, 6);
    const cm = combine([front, front, front], [side, side]);
    expect(cm?.waist).toBeCloseTo(ovalRound(26, 19), 0);
    expect(cm?.hip).toBeCloseTo(ovalRound(36, 25), 0);
  });

  it("throws the scan away if she moved", () => {
    expect(combine([front, { ...front, waist: front.waist + 3 }], [side])).toBeNull();
    expect(combine([front, { ...front, inseam: 40 }], [side])).toBeNull();
    expect(combine([], [side])).toBeNull();
    expect(combine([side], [side])).toBeNull(); // no shoulders in the front view
  });
});
