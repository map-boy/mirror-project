import type { DeskProduct } from "@womirror/contracts";
import { describe, expect, it } from "vitest";
import { draftOf, emptyDraft, fullCm, readDraft, type Draft } from "./draft";

const good = (): Draft => ({
  ...emptyDraft(),
  name: "Skirt",
  category: "skirt",
  price: "15000",
  sizes: [{ row: "1", label: "M", stock: "2", typed: { waist: "37,5", hip: "51" } }],
});

describe("draft", () => {
  it("doubles a flat width, but not a shoulder or a leg", () => {
    expect(fullCm("waist", "37,5")).toBe(75);
    expect(fullCm("shoulder", "39")).toBe(39);
    expect(fullCm("waist", " ")).toBeUndefined();
    expect(fullCm("waist", "abc")).toBeUndefined();
  });

  it("makes a garment the server accepts, and leaves out points this kind does not need", () => {
    const draft = good();
    draft.sizes[0]!.typed.bust = "50";
    expect(readDraft(draft)).toMatchObject({
      input: { priceRwf: 15000, sizes: [{ label: "M", stock: 2, cm: { waist: 75, hip: 102 } }] },
    });
    const result = readDraft(draft);
    expect("input" in result && result.input.sizes[0]?.cm).not.toHaveProperty("bust");
  });

  it("points at each wrong box", () => {
    const draft = { ...good(), name: " ", price: "" };
    draft.sizes[0]!.typed = { waist: "75" };
    draft.sizes[0]!.stock = "x";
    const result = readDraft(draft);
    expect("problems" in result && Object.keys(result.problems)).toEqual(
      expect.arrayContaining(["name", "priceRwf", "sizes.0.stock"]),
    );
  });

  it("opens a saved garment with the same numbers", () => {
    const saved: DeskProduct = {
      id: "a",
      shopId: "s",
      name: "Skirt",
      category: "skirt",
      cut: "slim",
      color: "#112233",
      priceRwf: 15000,
      stretchPercent: 4,
      toleranceCm: 1,
      photo: null,
      paused: true,
      version: 3,
      sizes: [{ label: "M", stock: 2, cm: { waist: 75, hip: 102, bust: undefined } }],
    };
    expect(readDraft(draftOf(saved))).toMatchObject({
      input: { version: 3, sizes: [{ cm: { waist: 75, hip: 102 } }] },
    });
  });
});
