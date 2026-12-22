import type { OrderKind, OrderStatus } from "@womirror/contracts";
import type { MessageKey } from "@womirror/i18n";

/** "Delivered" is the wrong word for a dress she bought in the shop. */
const VISIT: Partial<Record<OrderStatus, MessageKey>> = {
  confirmed: "visit.confirmed",
  delivered: "visit.delivered",
  cancelled: "visit.cancelled",
};
export const statusText = (kind: OrderKind, status: OrderStatus): MessageKey =>
  (kind === "try_in_shop" && VISIT[status]) || `status.${status}`;
