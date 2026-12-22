import { type Body } from "@womirror/fit-engine";
import {
  EYE_TO_ANKLE,
  LEVELS,
  MAX_SPREAD_CM,
  OVAL_CORRECTION,
  SHOULDER_JOINT_TO_BONE,
} from "./calibration";

/** One camera frame after the pose model: who is a person pixel, and where the joints are. */
export interface Frame {
  /** 0 to 1 per pixel, row by row. */
  mask: Float32Array;
  width: number;
  height: number;
  /** The 33 MediaPipe pose landmarks. x and y run from 0 to 1. */
  landmarks: readonly { x: number; y: number; visibility?: number }[];
}

export type View = "front" | "side";
/** Why a frame cannot be used. Each one is an instruction to the woman in the mirror. */
export type ScanIssue =
  | "not_visible"
  | "too_far"
  | "turn_front"
  | "turn_side"
  | "stand_straight"
  | "arms_out"
  | "feet_apart";

type Oval = "bust" | "waist" | "hip";
export type ViewReading = Record<Oval, number> & { shoulder?: number; inseam?: number };
export type FrameResult = { ok: true; reading: ViewReading } | { ok: false; issue: ScanIssue };

const J = {
  eyes: [2, 5],
  shoulders: [11, 12],
  elbows: [13, 14],
  wrists: [15, 16],
  hips: [23, 24],
  knees: [25, 26],
  ankles: [27, 28],
} as const;

interface Point {
  x: number;
  y: number;
  visibility: number;
}
const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** The unbroken run of body pixels around x on one row, with edges finer than a pixel. */
function runAt(frame: Frame, x: number, y: number): { left: number; right: number } | null {
  const { mask, width, height } = frame;
  const row = Math.round(y);
  if (row < 0 || row >= height) return null;
  const at = (col: number) => mask[row * width + col] ?? 0;
  const centre = Math.round(x);
  if (at(centre) < 0.5) return null;
  let l = centre;
  let r = centre;
  while (l > 0 && at(l - 1) >= 0.5) l--;
  while (r < width - 1 && at(r + 1) >= 0.5) r++;
  if (l === 0 || r === width - 1) return null; // cut off by the edge of the picture
  const edge = (inside: number, outside: number) => (inside - 0.5) / (inside - outside);
  return { left: l - edge(at(l), at(l - 1)), right: r + edge(at(r), at(r + 1)) };
}

/** Measures widths (front) or depths (side) in cm from one frame, or says what to fix. */
export function readFrame(frame: Frame, view: View, heightCm: number): FrameResult {
  const fail = (issue: ScanIssue): FrameResult => ({ ok: false, issue });
  const joint = (i: number): Point => {
    const p = frame.landmarks[i];
    return p
      ? { x: p.x * frame.width, y: p.y * frame.height, visibility: p.visibility ?? 0 }
      : { x: 0, y: 0, visibility: 0 };
  };
  const pair = (ids: readonly [number, number]) => [joint(ids[0]), joint(ids[1])] as const;
  const [eyes, shoulders, elbows, wrists, hips, knees, ankles] = [
    pair(J.eyes),
    pair(J.shoulders),
    pair(J.elbows),
    pair(J.wrists),
    pair(J.hips),
    pair(J.knees),
    pair(J.ankles),
  ];

  // From the side, one of each pair is hidden behind the body, so one good one is enough.
  const seen = (p: Point) =>
    p.visibility >= 0.6 && p.x > 0 && p.y > 0 && p.x < frame.width && p.y < frame.height;
  const needed = [eyes, shoulders, hips, ankles];
  const visible = needed.every(([a, b]) =>
    view === "front" ? seen(a) && seen(b) : seen(a) || seen(b),
  );
  if (!visible) return fail("not_visible");

  const eye = middle(...eyes);
  const shoulder = middle(...shoulders);
  const hip = middle(...hips);
  const ankle = middle(...ankles);
  const span = ankle.y - eye.y;
  const torso = hip.y - shoulder.y;
  if (torso <= 0 || span < frame.height * 0.45) return fail("too_far");
  const pxPerCm = span / (EYE_TO_ANKLE * heightCm);

  // Bent legs make her look shorter, and then every centimetre would be wrong.
  const bent = ([0, 1] as const).some((i) => {
    const [h, k, a] = [hips[i], knees[i], ankles[i]];
    const leg = Math.hypot(h.x - k.x, h.y - k.y) + Math.hypot(k.x - a.x, k.y - a.y);
    return seen(a) && seen(k) && leg > (a.y - h.y) * 1.06;
  });
  if (bent) return fail("stand_straight");

  const across = Math.abs(shoulders[0].x - shoulders[1].x) / torso;
  if (view === "front" && across < 0.5) return fail("turn_front");
  if (view === "side" && across > 0.35) return fail("turn_side");

  const widthAt = (level: number): number | null => {
    const x = shoulder.x + (hip.x - shoulder.x) * Math.min(level, 1);
    const run = runAt(frame, x, shoulder.y + torso * level);
    if (!run) return null;
    if (view === "front") {
      // If an arm touches the body, the run swallows it and the width is wrong.
      const touchesArm = [...elbows, ...wrists].some(
        (p) =>
          p.x > run.left &&
          p.x < run.right &&
          Math.abs(p.y - (shoulder.y + torso * level)) < torso * 0.4,
      );
      if (touchesArm) return null;
    }
    return (run.right - run.left) / pxPerCm;
  };
  const scan = ([from, to]: readonly [number, number]): number[] | null => {
    const steps = Math.max(8, Math.round((to - from) * torso));
    const all = Array.from({ length: steps + 1 }, (_, i) =>
      widthAt(from + ((to - from) * i) / steps),
    );
    return all.every((w) => w !== null) ? all : null;
  };

  const bust = widthAt(LEVELS.bust);
  const waistBand = scan(LEVELS.waist);
  if (bust === null || waistBand === null) return fail("arms_out");

  if (view === "side") {
    const hipBand = scan(LEVELS.hip);
    if (!hipBand) return fail("arms_out");
    return {
      ok: true,
      reading: { bust, waist: Math.min(...waistBand), hip: Math.max(...hipBand) },
    };
  }

  // Walk down between the legs to find where they part.
  let crotch: number | null = null;
  for (let y = Math.round(hip.y); y < ankle.y; y++) {
    const x = hip.x + ((ankle.x - hip.x) * (y - hip.y)) / (ankle.y - hip.y);
    if ((frame.mask[y * frame.width + Math.round(x)] ?? 0) < 0.5) {
      crotch = y;
      break;
    }
  }
  if (crotch === null) return fail("feet_apart");
  const hipEnd = Math.min(LEVELS.hip[1], (crotch - 1 - shoulder.y) / torso);
  const hipBand = hipEnd > LEVELS.hip[0] ? scan([LEVELS.hip[0], hipEnd]) : null;
  if (!hipBand) return fail("arms_out");

  const jointGap = Math.hypot(shoulders[0].x - shoulders[1].x, shoulders[0].y - shoulders[1].y);
  return {
    ok: true,
    reading: {
      bust,
      waist: Math.min(...waistBand),
      hip: Math.max(...hipBand),
      shoulder: (jointGap / pxPerCm) * SHOULDER_JOINT_TO_BONE,
      inseam: (ankle.y - crotch) / pxPerCm,
    },
  };
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? (s[mid] ?? NaN) : ((s[mid - 1] ?? NaN) + (s[mid] ?? NaN)) / 2;
}

/** Distance round an oval, from its width and depth (Ramanujan's formula). */
export function ovalRound(width: number, depth: number): number {
  const a = width / 2;
  const b = depth / 2;
  return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
}

/** Joins the front and side readings. Returns null if she moved too much to trust the numbers. */
export function combine(
  front: readonly ViewReading[],
  side: readonly ViewReading[],
): Body["cm"] | null {
  if (front.length === 0 || side.length === 0) return null;
  const steady = (readings: readonly ViewReading[], key: keyof ViewReading): number | null => {
    const values = readings.map((r) => r[key]).filter((v): v is number => v !== undefined);
    if (values.length === 0) return null;
    return Math.max(...values) - Math.min(...values) > MAX_SPREAD_CM ? null : median(values);
  };
  const cm: Body["cm"] = {};
  const half = (v: number) => Math.round(v * 2) / 2; // finer than half a cm would be a lie
  for (const key of ["bust", "waist", "hip"] as const) {
    const w = steady(front, key);
    const d = steady(side, key);
    if (w === null || d === null) return null;
    cm[key] = half(ovalRound(w, d) * OVAL_CORRECTION[key]);
  }
  for (const key of ["shoulder", "inseam"] as const) {
    const v = steady(front, key);
    if (v === null) return null;
    cm[key] = half(v);
  }
  return cm;
}
