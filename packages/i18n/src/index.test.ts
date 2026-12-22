import { describe, expect, it } from "vitest";
import en from "./en.json" with { type: "json" };
import fr from "./fr.json" with { type: "json" };
import rw from "./rw.json" with { type: "json" };
import { pickLocale, translate } from "./index";

const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

describe("translations", () => {
  it.each([
    ["rw", rw],
    ["fr", fr],
  ])("%s has the same keys and placeholders as English", (_name, other) => {
    expect(Object.keys(other).sort()).toEqual(Object.keys(en).sort());
    for (const [key, text] of Object.entries(en)) {
      const translated = (other as Record<string, string>)[key] ?? "";
      expect(translated.trim(), key).not.toBe("");
      expect(holes(translated), key).toEqual(holes(text));
    }
  });

  it("fills placeholders and leaves unknown ones visible", () => {
    expect(translate("en", "shop.buy", { size: "M" })).toBe("Order size M");
    expect(translate("en", "shop.buy")).toBe("Order size {size}");
  });

  it("picks the first language we support", () => {
    expect(pickLocale(["sw-KE", "fr-FR", "en"])).toBe("fr");
    expect(pickLocale(["de"])).toBe("en");
  });
});
