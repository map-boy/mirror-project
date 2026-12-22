import {
  deskState,
  productSaved,
  type DeskState,
  type OrderStatus,
  type ProductInput,
} from "@womirror/contracts";
import { asJson, call } from "../shop/api";

/** Everything the desk asks from the server. The key goes in a header, never in an address. */
export function deskApi(key: string) {
  const headers = { authorization: `Bearer ${key}` };
  const product = (id: string) => `/api/desk/products/${encodeURIComponent(id)}`;
  return {
    load: async (): Promise<DeskState> =>
      deskState.parse(await call("/api/desk", { headers, cache: "no-store" })),
    move: (orderId: string, status: OrderStatus) =>
      call(
        `/api/desk/orders/${encodeURIComponent(orderId)}/status`,
        asJson({ status }, { headers }),
      ),
    save: async (id: string | null, input: ProductInput): Promise<string> =>
      productSaved.parse(
        id
          ? await call(product(id), asJson(input, { method: "PUT", headers }))
          : await call("/api/desk/products", asJson(input, { headers })),
      ).id,
    remove: (id: string) => call(product(id), { method: "DELETE", headers }),
    photo: (id: string, picture: Blob) =>
      call(`${product(id)}/photo`, { method: "PUT", headers, body: picture }),
  };
}
export type DeskApi = ReturnType<typeof deskApi>;
