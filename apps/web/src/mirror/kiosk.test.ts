import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { isKiosk, STILL_HERE, watchIdle } from "./kiosk";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("wipes only after a quiet period, and can wipe again", () => {
  const target = new EventTarget();
  const onIdle = vi.fn();
  const stop = watchIdle(target, onIdle, 10);
  vi.advanceTimersByTime(9_000);
  target.dispatchEvent(new Event("pointerdown"));
  vi.advanceTimersByTime(9_000);
  expect(onIdle).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1_000);
  expect(onIdle).toHaveBeenCalledTimes(1);
  target.dispatchEvent(new Event("keydown"));
  vi.advanceTimersByTime(10_000);
  expect(onIdle).toHaveBeenCalledTimes(2);
  stop();
  target.dispatchEvent(new Event("keydown"));
  vi.advanceTimersByTime(60_000);
  expect(onIdle).toHaveBeenCalledTimes(2);
});

it("kiosk mode must be asked for", () => {
  expect(isKiosk("?kiosk=1")).toBe(true);
  expect(isKiosk("")).toBe(false);
});

it("waits while she changes clothes", () => {
  const target = new EventTarget();
  const onIdle = vi.fn();
  const stop = watchIdle(target, onIdle, 10);
  vi.advanceTimersByTime(9_000);
  target.dispatchEvent(new Event(STILL_HERE));
  vi.advanceTimersByTime(9_000);
  expect(onIdle).not.toHaveBeenCalled();
  stop();
});
