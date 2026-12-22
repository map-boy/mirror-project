import type { OrderReceipt, orderRequest } from "@womirror/contracts";
import type { z } from "zod";
import type { CatalogStore } from "../catalog/catalog-store";
import type { Order, OrderStore } from "./order-store";

export type PlaceOrderResult =
  | { ok: true; receipt: OrderReceipt }
  | { ok: false; error: "unknown_item" | "sold_out" | "id_already_used" };

const receipt = (order: Order): OrderReceipt => ({
  id: order.id,
  status: "received",
  totalRwf: order.totalRwf,
});

/** The rules of ordering. Knows nothing about HTTP. */
export async function placeOrder(
  input: z.output<typeof orderRequest>,
  deps: { catalog: CatalogStore; orders: OrderStore; now?: () => Date },
): Promise<PlaceOrderResult> {
  const existing = await deps.orders.find(input.id);
  if (existing) {
    // A retry on a bad connection returns the same receipt. A different order may not reuse the id.
    const same =
      existing.productId === input.productId &&
      existing.size === input.size &&
      existing.customer.phone === input.customer.phone;
    return same
      ? { ok: true, receipt: receipt(existing) }
      : { ok: false, error: "id_already_used" };
  }

  const product = await deps.catalog.product(input.productId);
  const size = product?.sizes.find((s) => s.label === input.size);
  if (!product || !size) return { ok: false, error: "unknown_item" };

  const order: Order = {
    id: input.id,
    productId: product.id,
    size: size.label,
    totalRwf: product.priceRwf, // always our price, never the client's
    rulesVersion: input.fit.rulesVersion,
    customer: input.customer,
    createdAt: (deps.now?.() ?? new Date()).toISOString(),
  };
  const placed = await deps.orders.placeIfInStock(order, size.stock);
  return placed ? { ok: true, receipt: receipt(order) } : { ok: false, error: "sold_out" };
}
