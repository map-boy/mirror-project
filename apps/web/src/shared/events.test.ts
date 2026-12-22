import { expect, it, vi } from "vitest";
import { count, visitEvents } from "./events";
import { memorySession } from "./session";

it("counts a new phone once, and a return in week 4 once", () => {
  const s = memorySession();
  const on = (day: string, look = false) => visitEvents(s, look, new Date(day));
  expect(on("2027-01-01", true)).toEqual(["first_open", "opened_from_look"]);
  expect(on("2027-01-02", true)).toEqual([]);
  expect(on("2027-01-21")).toEqual([]);
  expect(on("2027-01-22")).toEqual(["back_in_week_4"]);
  expect(on("2027-01-23")).toEqual([]);
});

it("sends only the name, and stays quiet when the network is down", async () => {
  const send = vi.fn(async (_url: string, _init: RequestInit) => {
    throw new Error("offline");
  });
  vi.stubGlobal("fetch", send);
  count("look_made");
  await Promise.resolve();
  expect(send.mock.calls[0]?.[1].body).toBe('{"name":"look_made"}');
});
