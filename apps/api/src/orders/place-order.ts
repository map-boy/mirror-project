import {
  canGiveFeedback,
  NEXT_STATUS,
  type Feedback,
  type OrderStatus,
  type OrderView,
  type orderRequest,
} from "@womirror/contracts";
import type { z } from "zod";
import type { CatalogStore } from "../catalog/catalog-store";
import { withoutBuyer, type OrderStore } from "./order-store";

/** Stops one person from emptying a shop with orders she will not collect. */
export const MAX_OPEN_ORDERS = 5;
/** Names, phones and addresses are deleted this long after an order is finished. */
export const KEEP_BUYER_DAYS = 90;

export type OrderError =
  | "unknown_item"
  | "sold_out"
  | "paused"
  | "too_many_open"
  | "id_already_used"
  | "not_allowed"
  | "changed";
export type OrderResult = { ok: true; order: OrderView } | { ok: false; error: OrderError };

const no = (error: OrderError): OrderResult => ({ ok: false, error });

/** The rules of ordering. Knows nothing about HTTP or SQL. */
export async function placeOrder(
  input: z.output<typeof orderRequest>,
  deps: { catalog: CatalogStore; orders: OrderStore; now: () => Date },
): Promise<OrderResult> {
  const existing = await deps.orders.find(input.id);
  if (existing) {
    // A retry on a bad connection returns the same order. A different order may not reuse the id.
    const same =
      existing.kind === input.kind &&
      existing.productId === input.productId &&
      existing.size === input.size &&
      existing.customer.phone === input.customer.phone;
    return same ? { ok: true, order: withoutBuyer(existing) } : no("id_already_used");
  }

  const product = await deps.catalog.product(input.productId);
  const size = product?.sizes.find((s) => s.label === input.size);
  if (!product || !size) return no("unknown_item");
  // Its measurements were wrong for somebody, so no FITS on it can be trusted. Trying it on is fine.
  if (product.paused && input.kind === "delivery") return no("paused");
  if ((await deps.orders.openCount(input.customer.phone)) >= MAX_OPEN_ORDERS)
    return no("too_many_open");

  const placed = await deps.orders.placeIfInStock({
    id: input.id,
    shopId: product.shopId,
    productId: product.id,
    size: size.label,
    kind: input.kind,
    totalRwf: product.priceRwf, // always our price, never the client's
    verdict: input.fit.verdict,
    rulesVersion: input.fit.rulesVersion,
    customer: { address: "", ...input.customer },
    createdAt: deps.now().toISOString(),
  });
  if (!placed) return no("sold_out");
  const saved = await deps.orders.find(input.id);
  if (!saved) throw new Error("Order vanished after saving");
  return { ok: true, order: withoutBuyer(saved) };
}

export async function moveOrder(
  shopId: string,
  id: string,
  to: OrderStatus,
  deps: { orders: OrderStore; now: () => Date },
): Promise<{ ok: true } | { ok: false; error: OrderError }> {
  const mine = await deps.orders.find(id, shopId);
  if (!mine) return { ok: false, error: "unknown_item" };
  if (!NEXT_STATUS[mine.kind][mine.status].includes(to)) return { ok: false, error: "not_allowed" };
  const moved = await deps.orders.move(shopId, id, mine.status, to, deps.now().toISOString());
  return moved ? { ok: true } : { ok: false, error: "changed" };
}

export async function judgeFit(
  id: string,
  feedback: Feedback,
  orders: OrderStore,
): Promise<OrderResult> {
  const order = await orders.find(id);
  if (!order) return no("unknown_item");
  if (!canGiveFeedback(order.kind, order.status)) return no("not_allowed");
  // Only a delivery was sold on a proven fit. For a try-on we promised nothing, so nothing was wrong.
  const wrongFits = feedback !== "good" && order.kind === "delivery";
  if (!(await orders.giveFeedback(id, feedback, wrongFits))) return no("changed");
  return { ok: true, order: { ...withoutBuyer(order), feedback } };
}
