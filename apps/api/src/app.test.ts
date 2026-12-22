import { catalog as catalogContract, deskState, type ProductInput } from "@womirror/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "./app";
import { demoKey, seedDemo } from "./catalog/demo-catalog";
import { sqliteCatalog } from "./catalog/sqlite-catalog";
import { readConfig } from "./config";
import { openDb, type Db } from "./db/open";
import { createEvents } from "./events/event-store";
import { readNumbers } from "./events/numbers";
import { createHandoffs } from "./handoff/handoff-store";
import { MAX_OPEN_ORDERS } from "./orders/place-order";
import { sqliteOrders } from "./orders/sqlite-orders";
import { visionProxy } from "./vision/vision-proxy";

const order = (over: object = {}) => ({
  id: crypto.randomUUID(),
  kind: "delivery",
  productId: "wrap-dress",
  size: "XL", // one in stock
  fit: { verdict: "FITS", rulesVersion: "test" },
  customer: { name: "Test Buyer", phone: "078 812 3456", address: "Gasabo, Remera, near stadium" },
  ...over,
});
const visit = (over: object = {}) =>
  order({
    kind: "try_in_shop",
    fit: { verdict: "NOT_SURE", rulesVersion: "test" },
    customer: { name: "Test Buyer", phone: "078 812 3456" },
    ...over,
  });
const skirt: ProductInput = {
  name: "New skirt",
  category: "skirt",
  cut: "slim",
  color: "#112233",
  priceRwf: 15000,
  stretchPercent: 4,
  version: 0,
  sizes: [{ label: "M", stock: 2, cm: { waist: 74, hip: 102 } }],
};
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

describe("api", () => {
  let db: Db;
  let time: Date;
  let app: ReturnType<typeof createApp>;
  const now = () => time;
  const make = (over: Partial<Parameters<typeof createApp>[0]> = {}) =>
    createApp({
      catalog: sqliteCatalog(db),
      orders: sqliteOrders(db),
      handoffs: createHandoffs(now, 1000),
      countEvent: createEvents(db, now).count,
      now,
      ...over,
    });
  beforeEach(async () => {
    time = new Date("2026-12-22T08:00:00Z");
    db = openDb(":memory:");
    await seedDemo(sqliteCatalog(db));
    app = make();
  });

  const send = (path: string, body: unknown, init: RequestInit = {}) =>
    app.request(path, {
      method: "POST",
      ...init,
      headers: { "content-type": "application/json", ...init.headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
  const post = (body: unknown) => send("/api/orders", body);
  const as = (shop: string) => ({ authorization: `Bearer ${demoKey(shop)}` });
  const desk = async (shop: string) =>
    deskState.parse(await (await app.request("/api/desk", { headers: as(shop) })).json());
  const move = (shop: string, id: string, status: string) =>
    send(`/api/desk/orders/${id}/status`, { status }, { headers: as(shop) });
  const deliver = async (id: string) => {
    for (const s of ["confirmed", "on_the_way", "delivered"])
      expect((await move("demo-a", id, s)).status).toBe(204);
  };
  const stock = async (id: string, size: string) =>
    (await sqliteCatalog(db).product(id))?.sizes.find((s) => s.label === size)?.stock;

  it("is healthy, and sends safe headers", async () => {
    const res = await app.request("/health");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(res.headers.get("permissions-policy")).toContain("camera=(self)");
  });

  it("serves a catalog that matches the contract", async () => {
    const res = await app.request("/api/catalog");
    const parsed = catalogContract.parse(await res.json());
    expect(parsed.products).toHaveLength(6);
    // A phone always asks if a garment was sold or paused, and pays no data if nothing changed.
    expect(res.headers.get("cache-control")).toBe("no-cache");
    const again = await app.request("/api/catalog", {
      headers: { "if-none-match": res.headers.get("etag")! },
    });
    expect(again.status).toBe(304);
  });

  it("hides internal errors", async () => {
    const broken = make({
      catalog: {
        ...sqliteCatalog(db),
        all: async () => {
          throw new Error("secret detail");
        },
      },
    });
    const res = await broken.request("/api/catalog");
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("secret detail");
  });

  describe("ordering", () => {
    it("uses the shop price, whatever the client says", async () => {
      const ok = await post(order());
      expect(ok.status).toBe(201);
      expect(await ok.json()).toMatchObject({ totalRwf: 32000, status: "received", isDemo: true });
      expect((await post(order({ priceRwf: 1 }))).status).toBe(400);
    });

    it("refuses a delivery without a proven fit", async () => {
      for (const verdict of ["NOT_SURE", "DOES_NOT_FIT", undefined])
        expect((await post(order({ fit: { verdict, rulesVersion: "test" } }))).status).toBe(400);
    });

    it("allows a visit to try it on when the fit is not proven, but not when it does not fit", async () => {
      expect((await post(visit())).status).toBe(201);
      const fit = { verdict: "DOES_NOT_FIT", rulesVersion: "test" };
      expect((await post(visit({ fit }))).status).toBe(400);
    });

    it("refuses body measurements", async () => {
      expect((await post(order({ body: { bust: 90 } }))).status).toBe(400);
      expect((await post(visit({ body: { bust: 90 } }))).status).toBe(400);
    });

    it("does not sell the last piece twice", async () => {
      const results = await Promise.all([post(order()), post(order())]);
      expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    });

    it("a retry with the same id makes one order", async () => {
      const same = order();
      expect((await post(same)).status).toBe(201);
      expect((await post(same)).status).toBe(201);
      expect((await post({ ...same, size: "M" })).status).toBe(409);
    });

    it("stops one phone from emptying the shop", async () => {
      for (let i = 0; i < MAX_OPEN_ORDERS; i++)
        expect((await post(visit({ productId: "linen-shirt", size: "M" }))).status).toBe(201);
      expect((await post(visit({ productId: "linen-shirt", size: "M" }))).status).toBe(429);
    });

    it.each([["0781234567"], ["+250 721 234 567"], ["250-791-234-567"]])("accepts %s", async (p) =>
      expect((await post(order({ customer: { ...order().customer, phone: p } }))).status).toBe(201),
    );

    it.each([["0711234567"], ["12345"], [""]])("rejects phone %s", async (p) => {
      const res = await post(order({ customer: { ...order().customer, phone: p } }));
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({ fields: ["customer.phone"] });
    });

    it("handles unknown items, broken JSON, huge bodies and unknown paths", async () => {
      expect((await post(order({ productId: "nope" }))).status).toBe(404);
      expect((await post("{broken")).status).toBe(400);
      expect((await post("x".repeat(20_000))).status).toBe(413);
      expect((await app.request("/nope")).status).toBe(404);
      expect((await app.request("/api/nope")).status).toBe(404);
      expect((await app.request("/api/orders/nope")).status).toBe(404);
    });
  });

  describe("after the order", () => {
    it("shows her the status, and never the buyer's name, phone or address", async () => {
      const mine = order();
      await post(mine);
      await move("demo-a", mine.id, "confirmed");
      const text = await (await app.request(`/api/orders/${mine.id}`)).text();
      expect(JSON.parse(text)).toMatchObject({ status: "confirmed", productName: "Wrap dress" });
      expect(text).not.toMatch(/Test Buyer|788123456|Remera/);
    });

    it("pauses a garment when a proven fit was wrong, until the shop measures it again", async () => {
      const mine = order({ size: "M" });
      await post(mine);
      const say = (feedback: string) => send(`/api/orders/${mine.id}/feedback`, { feedback });
      expect((await say("too_small")).status).toBe(409); // she does not have it yet
      await deliver(mine.id);
      expect((await say("magic")).status).toBe(400);
      expect(await (await say("too_small")).json()).toMatchObject({ feedback: "too_small" });
      expect((await say("good")).status).toBe(409); // one answer only

      expect((await post(order({ size: "M" }))).status).toBe(409);
      expect((await post(visit({ size: "M" }))).status).toBe(201);

      const dress = (await desk("demo-a")).products.find((p) => p.id === "wrap-dress")!;
      expect(dress.paused).toBe(true);
      const { id, shopId: _s, toleranceCm: _t, photo: _p, paused: _q, ...input } = dress;
      const saved = await send(`/api/desk/products/${id}`, input, {
        method: "PUT",
        headers: as("demo-a"),
      });
      expect(saved.status).toBe(200);
      expect((await post(order({ size: "M" }))).status).toBe(201);
    });

    it("does not pause a garment after a try-on, because we promised nothing", async () => {
      const mine = visit({ size: "M" });
      await post(mine);
      await move("demo-a", mine.id, "confirmed");
      await move("demo-a", mine.id, "cancelled");
      await send(`/api/orders/${mine.id}/feedback`, { feedback: "too_big" });
      expect((await desk("demo-a")).products[0]?.paused).toBe(false);
    });

    it("puts a cancelled or returned piece back in stock", async () => {
      const first = order();
      await post(first);
      expect(await stock("wrap-dress", "XL")).toBe(0);
      await move("demo-a", first.id, "cancelled");
      expect(await stock("wrap-dress", "XL")).toBe(1);
      const second = order();
      await post(second);
      await deliver(second.id);
      await move("demo-a", second.id, "returned");
      expect(await stock("wrap-dress", "XL")).toBe(1);
    });

    it("forgets the buyer 90 days after the order is finished, and not before", async () => {
      const [open, done] = [order({ size: "M" }), order({ size: "L" })];
      await post(open);
      await post(done);
      await deliver(done.id);
      const orders = sqliteOrders(db);
      expect(await orders.forgetBuyers("2026-12-22T07:00:00Z")).toBe(0);
      expect(await orders.forgetBuyers("2026-12-23T00:00:00Z")).toBe(1);
      expect((await orders.find(done.id))?.customer).toEqual({ name: "", phone: "", address: "" });
      expect((await orders.find(open.id))?.customer.name).toBe("Test Buyer");
    });
  });

  describe("shop desk", () => {
    it("opens only with the right key", async () => {
      for (const authorization of ["", "Bearer nope", "Basic demo-a-key"])
        expect((await app.request("/api/desk", { headers: { authorization } })).status).toBe(401);
      expect((await desk("demo-a")).shop.name).toBe("Demo Shop A");
      const saved = db.prepare("SELECT key_hash FROM shops").all();
      expect(JSON.stringify(saved)).not.toContain(demoKey("demo-a"));
    });

    it("shows a shop only its own clothes and orders, and lets it change nothing else", async () => {
      const mine = order();
      await post(mine);
      const other = await desk("demo-b");
      expect(other.orders).toEqual([]);
      expect(new Set(other.products.map((p) => p.shopId))).toEqual(new Set(["demo-b"]));
      expect((await move("demo-b", mine.id, "confirmed")).status).toBe(404);
      const request = (method: string, path: string, body?: string | Uint8Array<ArrayBuffer>) =>
        app.request(`/api/desk/products/wrap-dress${path}`, {
          method,
          headers: as("demo-b"),
          ...(body ? { body } : {}),
        });
      expect((await request("DELETE", "")).status).toBe(404);
      expect((await request("PUT", "", JSON.stringify({ ...skirt, version: 1 }))).status).toBe(404);
      expect((await request("PUT", "/photo", JPEG)).status).toBe(404);
      expect((await desk("demo-a")).orders[0]?.customer.phone).toBe("+250788123456");
    });

    it("moves an order only one allowed step at a time", async () => {
      const mine = order();
      await post(mine);
      expect((await move("demo-a", mine.id, "delivered")).status).toBe(409);
      expect((await move("demo-a", mine.id, "lost")).status).toBe(400);
      await deliver(mine.id);
      expect((await move("demo-a", mine.id, "cancelled")).status).toBe(409);
    });

    it("adds, changes and removes a garment", async () => {
      const added = await send("/api/desk/products", skirt, { headers: as("demo-a") });
      expect(added.status).toBe(201);
      const { id } = (await added.json()) as { id: string };
      const path = `/api/desk/products/${id}`;
      const put = (version: number, priceRwf: number) =>
        send(path, { ...skirt, version, priceRwf }, { method: "PUT", headers: as("demo-a") });
      expect((await put(1, 17000)).status).toBe(200);
      expect((await put(1, 18000)).status).toBe(409); // somebody changed it since
      const saved = (await desk("demo-a")).products.find((p) => p.id === id);
      expect(saved).toMatchObject({ priceRwf: 17000, toleranceCm: 1, version: 2 });
      expect((await app.request(path, { method: "DELETE", headers: as("demo-a") })).status).toBe(
        204,
      );
      expect((await post(order({ productId: id, size: "M" }))).status).toBe(404);
    });

    it("refuses to overwrite the stock with an old number after a sale", async () => {
      const before = (await desk("demo-a")).products[0]!;
      await post(order());
      const { id, shopId: _s, toleranceCm: _t, photo: _p, paused: _q, ...input } = before;
      const res = await send(`/api/desk/products/${id}`, input, {
        method: "PUT",
        headers: as("demo-a"),
      });
      expect(res.status).toBe(409);
      expect(await stock("wrap-dress", "XL")).toBe(0);
    });

    it("says what is wrong with a garment", async () => {
      const sizes = [{ label: "M", stock: 1, cm: { waist: 37 } }];
      const res = await send("/api/desk/products", { ...skirt, sizes }, { headers: as("demo-a") });
      expect(await res.json()).toMatchObject({
        problems: [
          { path: "sizes.0.cm.waist", message: "not_plausible" },
          { path: "sizes.0.cm.hip", message: "missing" },
        ],
      });
    });

    it("keeps real pictures and refuses anything else", async () => {
      const put = (body: string | Uint8Array<ArrayBuffer>) =>
        app.request("/api/desk/products/wrap-dress/photo", {
          method: "PUT",
          headers: { ...as("demo-a"), "content-type": "image/jpeg" },
          body,
        });
      expect((await put("<script>alert(1)</script>")).status).toBe(415);
      expect((await put(new Uint8Array(500_000))).status).toBe(413);
      expect((await put(JPEG)).status).toBe(204);
      const photo = (await sqliteCatalog(db).product("wrap-dress"))?.photo;
      const res = await app.request(photo!);
      expect(res.headers.get("content-type")).toBe("image/jpeg");
      expect(new Uint8Array(await res.arrayBuffer())).toEqual(JPEG);
      expect((await app.request("/api/products/wrap-dress/photo/old")).status).toBe(404);
    });
  });

  describe("from mirror to phone", () => {
    const put = (bytes: string | Uint8Array<ArrayBuffer>) =>
      app.request("/api/handoffs", { method: "POST", body: bytes });

    it("passes on the package and forgets it when it has arrived", async () => {
      const { id } = (await (await put(new Uint8Array([1, 2, 3]))).json()) as { id: string };
      const path = `/api/handoffs/${id}`;
      expect(new Uint8Array(await (await app.request(path)).arrayBuffer())).toEqual(
        new Uint8Array([1, 2, 3]),
      );
      await app.request(path, { method: "DELETE" });
      expect((await app.request(path)).status).toBe(404);
    });

    it("forgets it after 10 minutes, and says when it is full", async () => {
      const { id } = (await (await put(new Uint8Array(900))).json()) as { id: string };
      expect((await put(new Uint8Array(200))).status).toBe(503);
      expect((await put("")).status).toBe(400);
      time = new Date(time.getTime() + 10 * 60_000);
      expect((await app.request(`/api/handoffs/${id}`)).status).toBe(404);
      expect((await put(new Uint8Array(200))).status).toBe(201);
    });
  });

  it("counts events without knowing who, and refuses anything extra", async () => {
    expect((await send("/api/events", { name: "scan_started" })).status).toBe(204);
    expect((await send("/api/events", { name: "scan_done" })).status).toBe(204);
    expect((await send("/api/events", { name: "scan_done", bust: 90 })).status).toBe(400);
    const numbers = readNumbers(db);
    expect(numbers["Scans finished (goal 60%)"]).toBe("100% (1 of 1)");
    expect(numbers["Kept orders (goal 90%)"]).toBe("no data yet");
  });

  it("slows down one address and lets the others work", async () => {
    let who = "a";
    app = make({ address: () => who });
    for (let i = 0; i < 60; i++) await post("{");
    expect((await post("{")).status).toBe(429);
    who = "b";
    expect((await post("{")).status).toBe(400);
    who = "a";
    time = new Date(time.getTime() + 10 * 60_000);
    expect((await post("{")).status).toBe(400);
  });
});

describe("vision proxy", () => {
  it("says so when there is no service", async () =>
    expect((await visionProxy(undefined).request("/health")).status).toBe(503));

  it("never sends the token without encryption", () =>
    expect(() => visionProxy({ url: "http://x.test", token: "t" })).toThrow("https"));

  it("adds the token and passes the picture through", async () => {
    const fake = vi.fn<typeof fetch>(async () => Response.json({ person: null }));
    const proxy = visionProxy({ url: "https://x.test", token: "t" }, fake);
    const res = await proxy.request("/read", {
      method: "POST",
      headers: { "content-type": "image/jpeg", cookie: "private" },
      body: JPEG,
    });
    expect(await res.json()).toEqual({ person: null });
    const [url, init] = fake.mock.calls[0]!;
    expect(String(url)).toBe("https://x.test/vision-api/read");
    expect(init?.headers).toEqual({ authorization: "Bearer t", "content-type": "image/jpeg" });
  });

  it("answers calmly when the service is down", async () => {
    const down = visionProxy({ url: "https://x.test" }, async () => {
      throw new Error("down");
    });
    expect((await down.request("/health")).status).toBe(502);
  });
});

describe("config", () => {
  it("is safe by default, and keeps demo shops in their own file", () => {
    const real = readConfig({});
    expect(real).toMatchObject({ demo: false, trustProxy: false, vision: undefined });
    expect(readConfig({ DEMO: "1" }).dbFile).not.toBe(real.dbFile);
  });
});
