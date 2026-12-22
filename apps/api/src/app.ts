import {
  eventRequest,
  FEEDBACK,
  HANDOFF_MAX_BYTES,
  orderRequest,
  type EventName,
} from "@womirror/contracts";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { etag } from "hono/etag";
import { secureHeaders } from "hono/secure-headers";
import { z } from "zod";
import type { CatalogStore } from "./catalog/catalog-store";
import { deskRoutes } from "./desk/desk-routes";
import type { Handoffs } from "./handoff/handoff-store";
import { withoutBuyer, type OrderStore } from "./orders/order-store";
import { judgeFit, placeOrder, type OrderError } from "./orders/place-order";
import { log } from "./shared/log";
import { rateLimit } from "./shared/rate-limit";
import { visionProxy, type VisionTarget } from "./vision/vision-proxy";

export interface AppDeps {
  catalog: CatalogStore;
  orders: OrderStore;
  handoffs: Handoffs;
  countEvent: (name: EventName) => void;
  webOrigin?: string | undefined;
  vision?: VisionTarget | undefined;
  /** Whose request is this? Used only to slow down abuse. Never stored or logged. */
  address?: (c: Context) => string;
  now?: () => Date;
}

const STATUS: Record<OrderError, 400 | 404 | 409 | 429> = {
  unknown_item: 404,
  sold_out: 409,
  paused: 409,
  too_many_open: 429,
  id_already_used: 409,
  not_allowed: 409,
  changed: 409,
};
const uuid = z.uuid();
const feedbackRequest = z.strictObject({ feedback: z.enum(FEEDBACK) });

export function createApp({
  catalog,
  orders,
  handoffs,
  countEvent,
  webOrigin = "http://localhost:5173",
  vision,
  address = () => "local",
  now = () => new Date(),
}: AppDeps) {
  const app = new Hono();
  const limit = (max: number, minutes: number) => rateLimit(max, minutes, address, now);
  const body = (maxSize: number) =>
    bodyLimit({ maxSize, onError: (c) => c.json({ error: "too_large" }, 413) });
  const small = body(10 * 1024);

  app.use(async (c, next) => {
    const start = performance.now();
    await next();
    // Route pattern only. Never log bodies or real paths: an order id opens that order.
    log("request", {
      method: c.req.method,
      route: c.req.path.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, ":id"),
      status: c.res.status,
      ms: Math.round(performance.now() - start),
    });
  });
  app.use(
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'wasm-unsafe-eval'"], // the scanner in the browser is WebAssembly
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "blob:", "data:"],
        mediaSrc: ["'self'", "blob:"],
        workerSrc: ["'self'", "blob:"],
        objectSrc: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
      permissionsPolicy: { camera: ["self"], microphone: [], geolocation: [] },
      referrerPolicy: "no-referrer",
      strictTransportSecurity: "max-age=31536000",
    }),
  );
  app.use("/api/*", cors({ origin: webOrigin }));

  app.get("/health", (c) => c.json({ ok: true }));

  app.get("/api/catalog", etag(), async (c) => {
    // Always ask: stock and pauses change. If nothing changed, the answer is a few bytes.
    c.header("Cache-Control", "no-cache");
    return c.json(await catalog.all());
  });

  app.get("/api/products/:id/photo/:photoId", async (c) => {
    const photo = await catalog.photo(c.req.param("id"), c.req.param("photoId"));
    if (!photo) return c.json({ error: "not_found" }, 404);
    c.header("Content-Type", photo.type);
    c.header("Cache-Control", "public, max-age=31536000, immutable"); // a new photo has a new address
    return c.body(Uint8Array.from(photo.bytes));
  });

  app.post("/api/orders", limit(60, 10), small, async (c) => {
    const parsed = orderRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      const fields = parsed.error.issues.map((i) => i.path.join("."));
      return c.json({ error: "invalid_order", fields }, 400);
    }
    const result = await placeOrder(parsed.data, { catalog, orders, now });
    if (result.ok) return c.json(result.order, 201);
    return c.json({ error: result.error }, STATUS[result.error]);
  });

  app.get("/api/orders/:id", async (c) => {
    const id = uuid.safeParse(c.req.param("id"));
    const order = id.success ? await orders.find(id.data) : undefined;
    if (!order) return c.json({ error: "not_found" }, 404);
    c.header("Cache-Control", "no-store");
    return c.json(withoutBuyer(order));
  });

  app.post("/api/orders/:id/feedback", limit(60, 10), small, async (c) => {
    const parsed = feedbackRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "invalid_feedback" }, 400);
    const result = await judgeFit(c.req.param("id"), parsed.data.feedback, orders);
    if (result.ok) return c.json(result.order);
    return c.json({ error: result.error }, STATUS[result.error]);
  });

  app.post("/api/handoffs", limit(30, 10), body(HANDOFF_MAX_BYTES), async (c) => {
    const bytes = new Uint8Array(await c.req.arrayBuffer());
    if (bytes.length === 0) return c.json({ error: "empty" }, 400);
    const id = handoffs.put(bytes);
    return id ? c.json({ id }, 201) : c.json({ error: "full" }, 503);
  });
  app.get("/api/handoffs/:id", (c) => {
    const bytes = handoffs.get(c.req.param("id"));
    if (!bytes) return c.json({ error: "not_found" }, 404);
    c.header("Content-Type", "application/octet-stream");
    c.header("Cache-Control", "no-store");
    return c.body(bytes);
  });
  app.delete("/api/handoffs/:id", (c) => {
    handoffs.drop(c.req.param("id"));
    return c.body(null, 204);
  });

  app.post("/api/events", limit(600, 10), small, async (c) => {
    const parsed = eventRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "invalid_event" }, 400);
    countEvent(parsed.data.name);
    return c.body(null, 204);
  });

  app.use("/api/desk/*", limit(600, 10));
  app.route("/api/desk", deskRoutes({ catalog, orders, now }));

  app.use("/vision-api/*", limit(3000, 10));
  app.route("/vision-api", visionProxy(vision));

  app.all("/api/*", (c) => c.json({ error: "not_found" }, 404));
  app.notFound((c) => c.json({ error: "not_found" }, 404));
  app.onError((err, c) => {
    log("error", { name: err.name, message: err.message });
    return c.json({ error: "server_error" }, 500);
  });
  return app;
}
