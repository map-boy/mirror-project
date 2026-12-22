import type { EventName } from "@womirror/contracts";
import type { Session } from "./session";

const DAY_MS = 86_400_000;

/** Tells the server that something happened. Only the name: never who, where or which body. */
export function count(name: EventName): void {
  void fetch("/api/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name }),
    keepalive: true,
  }).catch(() => undefined); // counting must never get in her way
}

/**
 * Works out, on her own phone, if this is the first visit or a return in week 4. The phone sends
 * the answer once. The server never learns that two visits came from the same phone.
 */
export function visitEvents(session: Session, fromLook: boolean, now = new Date()): EventName[] {
  const first = session.get("seen");
  if (!first) {
    session.set("seen", now.toISOString().slice(0, 10));
    return fromLook ? ["first_open", "opened_from_look"] : ["first_open"];
  }
  const days = (now.getTime() - new Date(first).getTime()) / DAY_MS;
  if (days >= 21 && days < 28 && !session.get("week4")) {
    session.set("week4", "yes");
    return ["back_in_week_4"];
  }
  return [];
}
