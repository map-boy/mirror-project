import { expect, it } from "vitest";
import { parseHash } from "./use-hash";

it("reads addresses and survives broken ones", () => {
  expect(parseHash("#/shop/wrap-dress")).toEqual(["shop", "wrap-dress"]);
  expect(parseHash("")).toEqual([]);
  expect(parseHash("#/shop/%")).toEqual([]);
});
