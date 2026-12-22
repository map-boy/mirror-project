import {
  catalog,
  orderView,
  type Catalog,
  type Feedback,
  type OrderRequest,
  type OrderView,
} from "@womirror/contracts";

/** The server answered, and it said no. `code` is its reason, such as "sold_out". */
export class Refused extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(`${status} ${code}`);
  }
}

export async function call(path: string, init: RequestInit = {}): Promise<unknown> {
  const res = await fetch(path, init);
  const body: unknown = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.ok) return body;
  const code = (body as { error?: unknown } | null)?.error;
  throw new Refused(typeof code === "string" ? code : "unknown", res.status);
}

export const asJson = (body: unknown, init: RequestInit = {}): RequestInit => ({
  method: "POST",
  ...init,
  headers: { "content-type": "application/json", ...init.headers },
  body: JSON.stringify(body),
});

export const fetchCatalog = async (signal?: AbortSignal): Promise<Catalog> =>
  catalog.parse(await call("/api/catalog", signal ? { signal } : {}));

export const sendOrder = async (order: OrderRequest): Promise<OrderView> =>
  orderView.parse(await call("/api/orders", asJson(order)));

const orderPath = (id: string) => `/api/orders/${encodeURIComponent(id)}`;

/** Null when the server does not know this order. */
export async function fetchOrder(id: string): Promise<OrderView | null> {
  try {
    return orderView.parse(await call(orderPath(id), { cache: "no-store" }));
  } catch (error) {
    if (error instanceof Refused && error.status === 404) return null;
    throw error;
  }
}

export const sendFeedback = async (id: string, feedback: Feedback): Promise<OrderView> =>
  orderView.parse(await call(`${orderPath(id)}/feedback`, asJson({ feedback })));
