import type { Session } from "../shared/session";

const KEY = "orders";
const MOST = 20;

/** Ids of her orders, newest first. Only this phone knows that they belong together. */
export function readOrderIds(session: Session): string[] {
  try {
    const ids: unknown = JSON.parse(session.get(KEY) ?? "[]");
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function rememberOrder(session: Session, id: string): void {
  const ids = [id, ...readOrderIds(session).filter((known) => known !== id)];
  session.set(KEY, JSON.stringify(ids.slice(0, MOST)));
}
