import type { EventName } from "@womirror/contracts";
import type { Db } from "../db/open";

/** One number per day and event. There is nobody in here to find. */
export function createEvents(db: Db, now: () => Date) {
  return {
    count: (name: EventName) =>
      void db
        .prepare(
          `INSERT INTO events (day, name, count) VALUES (?, ?, 1)
           ON CONFLICT (day, name) DO UPDATE SET count = count + 1`,
        )
        .run(now().toISOString().slice(0, 10), name),
  };
}
export type Events = ReturnType<typeof createEvents>;
