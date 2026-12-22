import type { Catalog, DeskProduct, Product, ProductInput, Shop } from "@womirror/contracts";

export interface Photo {
  bytes: Uint8Array;
  type: string;
}
export type SaveResult = { ok: true; id: string } | { ok: false; error: "not_found" | "changed" };

/** Where shops and products live. Postgres can replace SQLite without touching routes or rules. */
export interface CatalogStore {
  all(): Promise<Catalog>;
  product(id: string): Promise<Product | undefined>;
  photo(productId: string, photoId: string): Promise<Photo | undefined>;

  addShop(shop: Shop, keyHash: string): Promise<void>;
  shopByKey(keyHash: string): Promise<Shop | undefined>;
  productsOf(shopId: string): Promise<DeskProduct[]>;
  /**
   * Adds a garment, or changes one of this shop's own. Fails with "changed" if the version is old.
   * Saving is a new measurement, so it also ends a pause.
   */
  save(shopId: string, id: string | null, input: ProductInput, newId?: string): Promise<SaveResult>;
  setPhoto(shopId: string, id: string, photo: Photo): Promise<boolean>;
  remove(shopId: string, id: string): Promise<boolean>;
}
