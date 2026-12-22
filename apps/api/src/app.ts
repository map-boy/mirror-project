import { orderRequest } from "@womirror/contracts";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { memoryCatalog, type CatalogStore } from "./catalog/catalog-store";
import { demoCatalog } from "./catalog/demo-catalog";
import { memoryOrders, type OrderStore } from "./orders/order-store";
import { placeOrder } from "./orders/place-order";
import { log } from "./shared/log";

export interface AppDeps {
  catalog?: CatalogStore;
  orders?: OrderStore;
  webOrigin?: string;
}

export function createApp({
  catalog = memoryCatalog(demoCatalog),
  orders = memoryOrders(),
  webOrigin = "http://localhost:5173",
}: AppDeps = {}) {
  const app = new Hono();

  app.use(secureHeaders());
  app.use("/api/*", cors({ origin: webOrigin }));
  app.use(
    "/api/*",
    bodyLimit({ maxSize: 10 * 1024, onError: (c) => c.json({ error: "too_large" }, 413) }),
  );
  app.use(async (c, next) => {
    const start = performance.now();
    await next();
    // Path only. Never log bodies: they hold names, phones and addresses.
    log("request", {
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      ms: Math.round(performance.now() - start),
    });
  });

  app.get("/health", (c) => c.json({ ok: true }));

  app.get("/api/catalog", async (c) => {
    c.header("Cache-Control", "public, max-age=300, stale-while-revalidate=86400");
    return c.json(await catalog.all());
  });

  app.post("/api/orders", async (c) => {
    const parsed = orderRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      const fields = parsed.error.issues.map((i) => i.path.join("."));
      return c.json({ error: "invalid_order", fields }, 400);
    }
    const result = await placeOrder(parsed.data, { catalog, orders });
    if (result.ok) return c.json(result.receipt, 201);
    return c.json({ error: result.error }, result.error === "unknown_item" ? 404 : 409);
  });

  app.notFound((c) => c.json({ error: "not_found" }, 404));
  app.onError((err, c) => {
    log("error", { path: c.req.path, name: err.name, message: err.message });
    return c.json({ error: "server_error" }, 500);
  });
  return app;
}
