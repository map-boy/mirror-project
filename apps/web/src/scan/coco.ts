import type { Frame } from "@womirror/body-vision";

export interface CocoJoint {
  x: number;
  y: number;
  visibility: number;
}

/** Place of each of YOLO's 17 joints in the 33-point list that the measuring code uses. */
const PLACE = [0, 2, 5, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28] as const;

export function cocoToPose(joints: readonly CocoJoint[]): Frame["landmarks"] {
  const all: CocoJoint[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  PLACE.forEach((to, from) => {
    const joint = joints[from];
    if (joint) all[to] = joint;
  });
  return all;
}
