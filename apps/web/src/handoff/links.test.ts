import type { Body } from "@womirror/fit-engine";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cameFromLook, lookLink, readSize, sizeLink, takeLink } from "./links";

beforeEach(() => vi.stubGlobal("window", { location: { origin: "https://w.test" } }));

describe("links", () => {
  it("knows when a shared look brought her", () => {
    expect(cameFromLook(new URL(lookLink("wrap-dress")).hash)).toBe(true);
    expect(cameFromLook(new URL(lookLink()).hash)).toBe(true);
    expect(cameFromLook("#/shop/wrap-dress")).toBe(false);
  });

  it("keeps the key and the measurements behind the #, where no server sees them", () => {
    const body: Body = { source: "shop_tape", measuredOn: "2026-12-22", cm: { bust: 90.5 } };
    for (const link of [takeLink("id", "KEY"), sizeLink(body)]) {
      const url = new URL(link);
      expect(url.pathname + url.search).toBe("/");
    }
    expect(readSize(sizeLink(body).split("/").at(-1))).toEqual(body);
  });

  it("ignores a broken size link", () => {
    for (const text of [undefined, "", "%%%", "e30"]) expect(readSize(text)).toBeNull();
  });
});
