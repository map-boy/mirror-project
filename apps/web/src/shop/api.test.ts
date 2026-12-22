import { afterEach, expect, it, vi } from "vitest";
import { fetchCatalog, sendOrder } from "./api";

afterEach(() => vi.unstubAllGlobals());
const reply = (body: unknown, status = 200) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(body, { status })),
  );

const order: Parameters<typeof sendOrder>[0] = {
  id: "3f0c3b5e-6a2e-4c67-9d0a-0c8f1f0f7a11",
  productId: "p",
  size: "M",
  fit: { verdict: "FITS", rulesVersion: "t" },
  customer: { name: "Test", phone: "0781234567", address: "Gasabo" },
  payment: "cash_on_delivery",
};

it("rejects server errors and replies that break the contract", async () => {
  reply({}, 500);
  await expect(fetchCatalog()).rejects.toThrow("500");
  await expect(sendOrder(order)).rejects.toThrow("500");
  reply({ shops: [], products: [{ id: "x" }] });
  await expect(fetchCatalog()).rejects.toThrow();
});

it("returns checked data", async () => {
  reply({ shops: [], products: [] });
  await expect(fetchCatalog(new AbortController().signal)).resolves.toEqual({
    shops: [],
    products: [],
  });
  const receipt = { id: order.id, status: "received", totalRwf: 5 };
  reply(receipt, 201);
  await expect(sendOrder(order)).resolves.toEqual(receipt);
});
