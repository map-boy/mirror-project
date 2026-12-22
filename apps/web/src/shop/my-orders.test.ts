import { expect, it } from "vitest";
import { memorySession } from "../shared/session";
import { readOrderIds, rememberOrder } from "./my-orders";

it("keeps the newest first, each once, and survives damaged storage", () => {
  const s = memorySession();
  expect(readOrderIds(s)).toEqual([]);
  ["a", "b", "a"].forEach((id) => rememberOrder(s, id));
  expect(readOrderIds(s)).toEqual(["a", "b"]);
  for (let i = 0; i < 30; i++) rememberOrder(s, `n${i}`);
  expect(readOrderIds(s)).toHaveLength(20);
  for (const bad of ["{", "null", "7", "[1,null]"]) {
    s.set("orders", bad);
    expect(readOrderIds(s)).toEqual([]);
  }
});
