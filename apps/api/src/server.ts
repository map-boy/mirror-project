import { serve } from "@hono/node-server";
import { createApp } from "./app";
import { log } from "./shared/log";

const port = Number(process.env["PORT"] || 8787);
serve({ fetch: createApp({ webOrigin: process.env["WEB_ORIGIN"] || undefined }).fetch, port }, () =>
  log("started", { port }),
);
