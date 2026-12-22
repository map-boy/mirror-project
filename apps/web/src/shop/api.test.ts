import { afterEach, expect, it, vi } from "vitest";
import { fetchCatalog, fetchOrder, sendFeedback, sendOrder } from "./api";

afterEach(() => vi.unstubAllGlobals());
const reply = (body: unknown, status = 200) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(body, { status })),
  );

const order: Parameters<typeof sendOrder>[0] = {
  kind: "delivery",
  id: "3f0c3b5e-6a2e-4c67-9d0a-0c8f1f0f7a11",
  productId: "p",
  size: "M",
  fit: { verdict: "FITS", rulesVersion: "t" },
  customer: { name: "Test", phone: "0781234567", address: "Gasabo" },
};

const view = {
  id: order.id,
  kind: "delivery",
  status: "received",
  productId: "p",
  productName: "Dress",
  size: "M",
  shopName: "Shop",
  totalRwf: 5,
  isDemo: false,
  createdAt: "2026-12-22T08:00:00Z",
  feedback: null,
};

it("knows the difference between a missing order and a broken server", async () => {
  reply({ error: "not_found" }, 404);
  await expect(fetchOrder(order.id)).resolves.toBeNull();
  reply({}, 500);
  await expect(fetchOrder(order.id)).rejects.toThrow("500");
});

it("says why the server refused", async () => {
  reply({ error: "sold_out" }, 409);
  await expect(sendOrder(order)).rejects.toMatchObject({ code: "sold_out", status: 409 });
});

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
  reply(view, 201);
  await expect(sendOrder(order)).resolves.toEqual(view);
  await expect(sendFeedback(order.id, "good")).resolves.toEqual(view);
  await expect(fetchOrder(order.id)).resolves.toEqual(view);
});
