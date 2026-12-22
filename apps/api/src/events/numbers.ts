import type { Db } from "../db/open";

const percent = (part: number, whole: number) =>
  whole === 0 ? "no data yet" : `${Math.round((100 * part) / whole)}% (${part} of ${whole})`;

/** The success metrics of the PRD, from real rows. Demo shops are left out. */
export function readNumbers(db: Db): Record<string, string> {
  const events = Object.fromEntries(
    (
      db.prepare("SELECT name, sum(count) AS n FROM events GROUP BY name").all() as {
        name: string;
        n: number;
      }[]
    ).map((r) => [r.name, r.n]),
  );
  const orders = (where: string) =>
    (
      db
        .prepare(
          `SELECT count(*) AS n FROM orders JOIN shops ON shops.id = shop_id
           WHERE is_demo = 0 AND (${where})`,
        )
        .get() as { n: number }
    ).n;
  const n = (name: string) => events[name] ?? 0;
  const arrived = "kind = 'delivery' AND status IN ('delivered', 'returned')";
  return {
    "Kept orders (goal 90%)": percent(
      orders("kind = 'delivery' AND status = 'delivered'"),
      orders(arrived),
    ),
    "Wrong FITS, of women who answered (goal under 2%)": percent(
      orders(`${arrived} AND feedback IN ('too_small', 'too_big')`),
      orders(`${arrived} AND feedback IS NOT NULL`),
    ),
    "Tried in shop, then bought": percent(
      orders("kind = 'try_in_shop' AND status = 'delivered'"),
      orders("kind = 'try_in_shop' AND status IN ('delivered', 'returned', 'cancelled')"),
    ),
    "Scans finished (goal 60%)": percent(n("scan_done"), n("scan_started")),
    "New phones that came from a shared look (goal 25%)": percent(
      n("opened_from_look"),
      n("first_open"),
    ),
    "Back in week 4, of all phones (goal 25%)": percent(n("back_in_week_4"), n("first_open")),
    "Looks made": String(n("look_made")),
    "Looks shared": String(n("look_shared")),
  };
}
