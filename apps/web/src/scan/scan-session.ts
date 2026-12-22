import {
  combine,
  FRAMES_PER_VIEW,
  readFrame,
  type Frame,
  type ScanIssue,
  type View,
  type ViewReading,
} from "@womirror/body-vision";
import type { Body } from "@womirror/fit-engine";

export type ScanStep =
  | { kind: "guide"; view: View; issue: ScanIssue | null; progress: number }
  | { kind: "moved" }
  | { kind: "done"; cm: Body["cm"] };

/** Front view first, then side. A bad frame clears the view, so only a steady pose counts. */
export function createScan(heightCm: number) {
  let readings: Record<View, ViewReading[]> = { front: [], side: [] };
  let view: View = "front";

  return (frame: Frame | null): ScanStep => {
    const result = frame ? readFrame(frame, view, heightCm) : null;
    if (!result?.ok) {
      readings[view] = [];
      return { kind: "guide", view, issue: result ? result.issue : "not_visible", progress: 0 };
    }
    readings[view].push(result.reading);
    const progress = readings[view].length / FRAMES_PER_VIEW;
    if (progress < 1) return { kind: "guide", view, issue: null, progress };
    if (view === "front") {
      view = "side";
      return { kind: "guide", view, issue: null, progress: 0 };
    }
    const cm = combine(readings.front, readings.side);
    if (cm) return { kind: "done", cm };
    readings = { front: [], side: [] };
    view = "front";
    return { kind: "moved" };
  };
}
