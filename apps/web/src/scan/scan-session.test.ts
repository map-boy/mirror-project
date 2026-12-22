import { FRAMES_PER_VIEW, type FrameResult } from "@womirror/body-vision";
import { beforeEach, expect, it, vi } from "vitest";
import { createScan } from "./scan-session";

const next = vi.hoisted(() => ({ result: null as unknown }));
vi.mock("@womirror/body-vision", async (original) => ({
  ...(await original<typeof import("@womirror/body-vision")>()),
  readFrame: () => next.result,
}));

const frame = { mask: new Float32Array(1), width: 1, height: 1, landmarks: [] };
const good = (waist = 26): FrameResult => ({
  ok: true,
  reading: { bust: 32, waist, hip: 36, shoulder: 38, inseam: 76 },
});
let scan: ReturnType<typeof createScan>;
const feed = (result: FrameResult, times: number) => {
  next.result = result;
  let step = scan(frame);
  for (let i = 1; i < times; i++) step = scan(frame);
  return step;
};
beforeEach(() => {
  scan = createScan(165);
});

it("goes front, side, done", () => {
  expect(feed(good(), FRAMES_PER_VIEW)).toMatchObject({ kind: "guide", view: "side", progress: 0 });
  expect(feed(good(), FRAMES_PER_VIEW)).toMatchObject({ kind: "done", cm: { shoulder: 38 } });
});

it("one bad frame starts the view again", () => {
  feed(good(), FRAMES_PER_VIEW - 1);
  expect(feed({ ok: false, issue: "arms_out" }, 1)).toMatchObject({
    issue: "arms_out",
    progress: 0,
  });
  expect(feed(good(), 1)).toMatchObject({ view: "front", progress: 1 / FRAMES_PER_VIEW });
  expect(scan(null)).toMatchObject({ issue: "not_visible" });
});

it("starts over when the readings do not agree", () => {
  feed(good(), FRAMES_PER_VIEW);
  feed(good(26), FRAMES_PER_VIEW - 1);
  expect(feed(good(31), 1)).toEqual({ kind: "moved" });
  expect(feed(good(), 1)).toMatchObject({ view: "front" });
});
