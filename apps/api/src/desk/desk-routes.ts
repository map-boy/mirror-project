import {
  ORDER_STATUSES,
  PHOTO_MAX_BYTES,
  productInput,
  type DeskState,
  type Shop,
} from "@womirror/contracts";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import type { CatalogStore } from "../catalog/catalog-store";
import type { OrderStore } from "../orders/order-store";
import { moveOrder } from "../orders/place-order";
import { photoType } from "./photo-type";
import { hashKey } from "./shop-key";

interface Deps {
  catalog: CatalogStore;
  orders: OrderStore;
  now: () => Date;
}
const moveRequest = z.strictObject({ status: z.enum(ORDER_STATUSES) });

/** Everything a shop can do. The shop always comes from the key, never from the request. */
export function deskRoutes({ catalog, orders, now }: Deps) {
  const desk = new Hono<{ Variables: { shop: Shop } }>();

  desk.use(async (c, next) => {
    const key = c.req.header("authorization")?.match(/^Bearer (.{1,100})$/)?.[1];
    const shop = key && (await catalog.shopByKey(hashKey(key)));
    if (!shop) return c.json({ error: "wrong_key" }, 401);
    c.set("shop", shop);
    c.header("Cache-Control", "no-store");
    return next();
  });

  desk.get("/", async (c) => {
    const shop = c.get("shop");
    const state: DeskState = {
      shop,
      products: await catalog.productsOf(shop.id),
      orders: await orders.ofShop(shop.id),
    };
    return c.json(state);
  });

  const small = bodyLimit({
    maxSize: 20 * 1024,
    onError: (c) => c.json({ error: "too_large" }, 413),
  });
  desk.on(["POST", "PUT"], ["/products", "/products/:id"], small, async (c) => {
    const id = c.req.param("id") ?? null;
    if ((id === null) !== (c.req.method === "POST")) return c.json({ error: "not_found" }, 404);
    const parsed = productInput.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      const problems = parsed.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      }));
      return c.json({ error: "invalid_product", problems }, 400);
    }
    const saved = await catalog.save(c.get("shop").id, id, parsed.data);
    if (saved.ok) return c.json({ id: saved.id }, id ? 200 : 201);
    return c.json({ error: saved.error }, saved.error === "not_found" ? 404 : 409);
  });

  desk.delete("/products/:id", async (c) =>
    (await catalog.remove(c.get("shop").id, c.req.param("id")))
      ? c.body(null, 204)
      : c.json({ error: "not_found" }, 404),
  );

  desk.put(
    "/products/:id/photo",
    bodyLimit({ maxSize: PHOTO_MAX_BYTES, onError: (c) => c.json({ error: "too_large" }, 413) }),
    async (c) => {
      const bytes = new Uint8Array(await c.req.arrayBuffer());
      const type = photoType(bytes);
      if (!type) return c.json({ error: "not_a_picture" }, 415);
      const saved = await catalog.setPhoto(c.get("shop").id, c.req.param("id"), { bytes, type });
      return saved ? c.body(null, 204) : c.json({ error: "not_found" }, 404);
    },
  );

  desk.post("/orders/:id/status", small, async (c) => {
    const parsed = moveRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "invalid_status" }, 400);
    const moved = await moveOrder(c.get("shop").id, c.req.param("id"), parsed.data.status, {
      orders,
      now,
    });
    if (moved.ok) return c.body(null, 204);
    return c.json({ error: moved.error }, moved.error === "unknown_item" ? 404 : 409);
  });

  return desk;
}
