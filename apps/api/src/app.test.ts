import { catalog } from "@womirror/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "./app";

const order = (over: object = {}) => ({
  id: crypto.randomUUID(),
  productId: "wrap-dress",
  size: "XL", // one in stock
  fit: { verdict: "FITS", rulesVersion: "test" },
  customer: { name: "Test Buyer", phone: "078 812 3456", address: "Gasabo, Remera, near stadium" },
  payment: "cash_on_delivery",
  ...over,
});

describe("api", () => {
  let app: ReturnType<typeof createApp>;
  beforeEach(() => {
    app = createApp();
  });
  const post = (body: unknown) =>
    app.request("/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });

  it("is healthy", async () => {
    expect((await app.request("/health")).status).toBe(200);
  });

  it("serves a catalog that matches the contract", async () => {
    const res = await app.request("/api/catalog");
    expect(catalog.safeParse(await res.json()).success).toBe(true);
    expect(res.headers.get("cache-control")).toContain("max-age");
  });

  it("uses the shop price, whatever the client says", async () => {
    const ok = await post(order());
    expect(ok.status).toBe(201);
    expect(await ok.json()).toMatchObject({ totalRwf: 32000, status: "received" });
    expect((await post(order({ priceRwf: 1 }))).status).toBe(400);
  });

  it("refuses an order without a proven fit", async () => {
    for (const verdict of ["NOT_SURE", "DOES_NOT_FIT", undefined]) {
      expect((await post(order({ fit: { verdict, rulesVersion: "test" } }))).status).toBe(400);
    }
  });

  it("refuses body measurements", async () => {
    expect((await post(order({ body: { bust: 90 } }))).status).toBe(400);
  });

  it("does not sell the last piece twice", async () => {
    const results = await Promise.all([post(order()), post(order())]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it("a retry with the same id makes one order", async () => {
    const same = order();
    expect((await post(same)).status).toBe(201);
    expect((await post(same)).status).toBe(201);
    const changed = await post({ ...same, size: "M" });
    expect(changed.status).toBe(409);
  });

  it.each([["0781234567"], ["+250 721 234 567"], ["250-791-234-567"]])("accepts %s", async (p) => {
    const o = order();
    expect((await post({ ...o, customer: { ...o.customer, phone: p } })).status).toBe(201);
  });

  it.each([["0711234567"], ["12345"], [""]])("rejects phone %s", async (p) => {
    const o = order();
    const res = await post({ ...o, customer: { ...o.customer, phone: p } });
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ fields: ["customer.phone"] });
  });

  it("handles unknown items, broken JSON, huge bodies and unknown paths", async () => {
    expect((await post(order({ productId: "nope" }))).status).toBe(404);
    expect((await post("{broken")).status).toBe(400);
    expect((await post("x".repeat(20_000))).status).toBe(413);
    expect((await app.request("/nope")).status).toBe(404);
  });

  it("hides internal errors", async () => {
    const broken = createApp({
      catalog: {
        all: async () => {
          throw new Error("secret detail");
        },
        product: async () => undefined,
      },
    });
    const res = await broken.request("/api/catalog");
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("secret detail");
  });
});
