import { serve } from "@hono/node-server";
import { getConnInfo } from "@hono/node-server/conninfo";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { relative } from "node:path";
import { createApp } from "./app";
import { demoKey, seedDemo } from "./catalog/demo-catalog";
import { sqliteCatalog } from "./catalog/sqlite-catalog";
import { readConfig } from "./config";
import { openDb } from "./db/open";
import { createEvents } from "./events/event-store";
import { createHandoffs } from "./handoff/handoff-store";
import { KEEP_BUYER_DAYS } from "./orders/place-order";
import { sqliteOrders } from "./orders/sqlite-orders";
import { log } from "./shared/log";

const config = readConfig(process.env);
const now = () => new Date();
const db = openDb(config.dbFile);
const catalog = sqliteCatalog(db);
const orders = sqliteOrders(db);
const handoffs = createHandoffs(now);
const events = createEvents(db, now);
if (config.demo) {
  await seedDemo(catalog);
  log("demo", { note: "Invented shops. Open #/desk with this key", key: demoKey("demo-a") });
}

const app = createApp({
  catalog,
  orders,
  handoffs,
  countEvent: events.count,
  webOrigin: config.webOrigin,
  vision: config.vision,
  now,
  address: (c) =>
    (config.trustProxy && c.req.header("x-forwarded-for")?.split(",").at(-1)?.trim()) ||
    getConnInfo(c).remote.address ||
    "unknown",
});

// In production the same server also gives out the web app.
const site = new Hono();
if (config.webDir) {
  const root = relative(process.cwd(), config.webDir) || ".";
  site.use(async (c, next) => {
    await next();
    // File names in /assets change when their content changes. Everything else must be asked again.
    const forever = c.req.path.startsWith("/assets/");
    if (c.res.ok && !c.res.headers.has("Cache-Control"))
      c.header("Cache-Control", forever ? "public, max-age=31536000, immutable" : "no-cache");
  });
  app.get("/*", serveStatic({ root }));
}
site.route("/", app);

const server = serve({ fetch: site.fetch, port: config.port }, () =>
  log("started", { port: config.port }),
);

const tidy = async () => {
  handoffs.clean();
  const before = new Date(now().getTime() - KEEP_BUYER_DAYS * 86_400_000).toISOString();
  const forgotten = await orders.forgetBuyers(before);
  if (forgotten) log("buyers_forgotten", { count: forgotten });
};
await tidy();
setInterval(() => void tidy(), 3_600_000).unref();
setInterval(() => handoffs.clean(), 60_000).unref();

for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.once(signal, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
