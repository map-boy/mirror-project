import type { Context, MiddlewareHandler } from "hono";

/**
 * Allows `max` requests per address in each window. Generous on purpose: in Rwanda many phones
 * share one mobile network address, so a tight limit would block real women.
 */
export function rateLimit(
  max: number,
  minutes: number,
  address: (c: Context) => string,
  now: () => Date,
): MiddlewareHandler {
  let seen = new Map<string, number>();
  let ends = 0;
  return async (c, next) => {
    const time = now().getTime();
    if (time >= ends) {
      seen = new Map();
      ends = time + minutes * 60_000;
    }
    const who = address(c);
    const count = (seen.get(who) ?? 0) + 1;
    seen.set(who, count);
    if (count > max) {
      c.header("Retry-After", String(Math.ceil((ends - time) / 1000)));
      return c.json({ error: "slow_down" }, 429);
    }
    return next();
  };
}
