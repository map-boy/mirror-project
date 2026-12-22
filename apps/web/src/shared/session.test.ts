import { describe, expect, it } from "vitest";
import { deviceSession, memorySession, parseBody } from "./session";

function fakeStorage(): Storage {
  const store: Record<string, string> = {};
  return Object.defineProperties(store, {
    getItem: { value: (k: string) => store[k] ?? null },
    setItem: { value: (k: string, v: string) => void (store[k] = v) },
    removeItem: { value: (k: string) => void delete store[k] },
  }) as unknown as Storage;
}

describe("session", () => {
  it("clears only our own keys on a phone", () => {
    const storage = fakeStorage();
    storage.setItem("other-app", "keep");
    const s = deviceSession(storage);
    s.set("body", "1");
    expect(s.get("body")).toBe("1");
    s.clear();
    expect(s.get("body")).toBeNull();
    expect(storage.getItem("other-app")).toBe("keep");
  });

  it("forgets everything on a shop mirror", () => {
    const s = memorySession();
    s.set("body", "1");
    expect(s.get("body")).toBe("1");
    s.clear();
    expect(s.get("body")).toBeNull();
  });
});

describe("parseBody", () => {
  it("round-trips good data and drops bad values", () => {
    const text = JSON.stringify({
      source: "shop_tape",
      measuredOn: "2026-12-01",
      cm: { bust: 90, waist: "72", extra: 1 },
    });
    expect(parseBody(text)).toEqual({
      source: "shop_tape",
      measuredOn: "2026-12-01",
      cm: { bust: 90 },
    });
  });

  it("treats an unknown source as the least exact one", () => {
    const text = JSON.stringify({ source: "magic", measuredOn: "2026-12-01", cm: { bust: 90 } });
    expect(parseBody(text)?.source).toBe("camera");
  });

  it.each([null, "", "{", "null", "{}", '{"measuredOn":"x"}', '{"measuredOn":"x","cm":null}'])(
    "treats %s as not measured",
    (text) => expect(parseBody(text)).toBeNull(),
  );
});
