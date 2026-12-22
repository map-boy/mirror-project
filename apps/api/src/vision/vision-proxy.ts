import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";

export interface VisionTarget {
  url: string;
  token?: string | undefined;
}

/**
 * Passes scan pictures to the vision service, so the browser talks to one address only and never
 * sees the token. The picture goes straight through: nothing is kept or logged.
 */
export function visionProxy(target: VisionTarget | undefined, send: typeof fetch = fetch) {
  const vision = new Hono();
  // Without a service the app uses the scanner inside the browser.
  if (!target) return vision.all("/*", (c) => c.json({ error: "no_vision" }, 503));
  if (target.token && !target.url.startsWith("https://"))
    throw new Error("VISION_TOKEN is set, so VISION_URL must start with https://");

  const headers = target.token ? { authorization: `Bearer ${target.token}` } : undefined;
  const pass = async (path: string, init: RequestInit) => {
    const res = await send(new URL(`/vision-api/${path}`, target.url), {
      ...init,
      headers: { ...headers, ...(init.headers as Record<string, string> | undefined) },
      signal: AbortSignal.timeout(15_000),
    });
    return new Response(res.body, {
      status: res.status,
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    });
  };
  vision.get("/health", () => pass("health", {}));
  vision.post(
    "/read",
    bodyLimit({ maxSize: 1_000_000, onError: (c) => c.json({ error: "too_large" }, 413) }),
    async (c) =>
      pass("read", {
        method: "POST",
        headers: { "content-type": c.req.header("content-type") ?? "" },
        body: await c.req.arrayBuffer(),
      }),
  );
  vision.onError((_, c) => c.json({ error: "vision_away" }, 502));
  return vision;
}
