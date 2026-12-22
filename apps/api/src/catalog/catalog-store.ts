import type { Catalog, Product } from "@womirror/contracts";

/** Where products come from. Swap this for Postgres or a shop feed without touching routes. */
export interface CatalogStore {
  all(): Promise<Catalog>;
  product(id: string): Promise<Product | undefined>;
}

export function memoryCatalog(data: Catalog): CatalogStore {
  return {
    all: async () => data,
    product: async (id) => data.products.find((p) => p.id === id),
  };
}
