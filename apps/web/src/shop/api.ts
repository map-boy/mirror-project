import {
  catalog,
  orderReceipt,
  type Catalog,
  type OrderReceipt,
  type OrderRequest,
} from "@womirror/contracts";

export async function fetchCatalog(signal?: AbortSignal): Promise<Catalog> {
  const res = await fetch("/api/catalog", signal ? { signal } : {});
  if (!res.ok) throw new Error(`Catalog failed: ${res.status}`);
  return catalog.parse(await res.json());
}

export async function sendOrder(order: OrderRequest): Promise<OrderReceipt> {
  const res = await fetch("/api/orders", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(order),
  });
  if (!res.ok) throw new Error(`Order failed: ${res.status}`);
  return orderReceipt.parse(await res.json());
}
