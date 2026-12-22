import { expect, it } from "vitest";
import { cocoToPose } from "./coco";

it("puts YOLO joints where the measuring code looks for them", () => {
  const joints = Array.from({ length: 17 }, (_, i) => ({ x: i, y: i, visibility: 1 }));
  const all = cocoToPose(joints);
  expect(all).toHaveLength(33);
  // COCO: 1-2 eyes, 5-6 shoulders, 11-12 hips, 13-14 knees, 15-16 ankles.
  const at = (i: number) => all[i]?.x;
  expect([2, 5, 11, 12, 23, 24, 25, 26, 27, 28].map(at)).toEqual([
    1, 2, 5, 6, 11, 12, 13, 14, 15, 16,
  ]);
  expect(all[1]?.visibility).toBe(0);
  expect(cocoToPose([])[27]?.visibility).toBe(0);
});
