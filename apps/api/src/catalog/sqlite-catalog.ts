import type { DeskProduct, Product, Shop } from "@womirror/contracts";
import { randomUUID } from "node:crypto";
import { inTransaction, type Db } from "../db/open";
import type { CatalogStore } from "./catalog-store";

/** How far a sewn piece may differ from the measured one. Set by us, never by the shop. */
export const SEWING_TOLERANCE_CM = 1;

interface ProductRow {
  id: string;
  shop_id: string;
  name: string;
  category: Product["category"];
  cut: Product["cut"];
  color: string;
  price_rwf: number;
  stretch_percent: number;
  tolerance_cm: number;
  paused: number;
  version: number;
  photo_id: string | null;
}
interface SizeRow {
  product_id: string;
  label: string;
  stock: number;
  bust: number | null;
  waist: number | null;
  hip: number | null;
  shoulder: number | null;
  inseam: number | null;
}
interface ShopRow {
  id: string;
  name: string;
  district: string;
  is_demo: number;
}

const COLUMNS = `id, shop_id, name, category, cut, color, price_rwf, stretch_percent, tolerance_cm,
  paused, version, photo_id`; // not the photo itself: it is large

const toShop = (r: ShopRow): Shop => ({
  id: r.id,
  name: r.name,
  district: r.district,
  isDemo: r.is_demo === 1,
});

export function sqliteCatalog(db: Db): CatalogStore {
  const read = (where: string, ...values: string[]): DeskProduct[] => {
    const rows = db
      .prepare(`SELECT ${COLUMNS} FROM products WHERE removed = 0 AND ${where} ORDER BY rowid`)
      .all(...values) as unknown as ProductRow[];
    const sizes = db
      .prepare(
        `SELECT * FROM sizes WHERE product_id IN (SELECT id FROM products WHERE removed = 0 AND ${where})
         ORDER BY product_id, position`,
      )
      .all(...values) as unknown as SizeRow[];
    const byProduct = Map.groupBy(sizes, (s) => s.product_id);
    return rows.map((r) => ({
      id: r.id,
      shopId: r.shop_id,
      name: r.name,
      category: r.category,
      cut: r.cut,
      color: r.color,
      priceRwf: r.price_rwf,
      stretchPercent: r.stretch_percent,
      toleranceCm: r.tolerance_cm,
      paused: r.paused === 1,
      version: r.version,
      photo: r.photo_id ? `/api/products/${r.id}/photo/${r.photo_id}` : null,
      sizes: (byProduct.get(r.id) ?? []).map((s) => ({
        label: s.label,
        stock: s.stock,
        cm: {
          bust: s.bust ?? undefined,
          waist: s.waist ?? undefined,
          hip: s.hip ?? undefined,
          shoulder: s.shoulder ?? undefined,
          inseam: s.inseam ?? undefined,
        },
      })),
    }));
  };
  const withoutVersion = ({ version: _, ...product }: DeskProduct): Product => product;

  return {
    all: async () => ({
      shops: (db.prepare("SELECT * FROM shops ORDER BY rowid").all() as unknown as ShopRow[]).map(
        toShop,
      ),
      products: read("1 = 1").map(withoutVersion),
    }),
    product: async (id) => read("id = ?", id).map(withoutVersion)[0],
    photo: async (productId, photoId) => {
      const row = db
        .prepare("SELECT photo, photo_type FROM products WHERE id = ? AND photo_id = ?")
        .get(productId, photoId) as { photo: Uint8Array; photo_type: string } | undefined;
      return row && { bytes: row.photo, type: row.photo_type };
    },

    addShop: async (shop, keyHash) =>
      void db
        .prepare("INSERT INTO shops (id, name, district, is_demo, key_hash) VALUES (?, ?, ?, ?, ?)")
        .run(shop.id, shop.name, shop.district, shop.isDemo ? 1 : 0, keyHash),
    shopByKey: async (keyHash) => {
      const row = db.prepare("SELECT * FROM shops WHERE key_hash = ?").get(keyHash) as
        ShopRow | undefined;
      return row && toShop(row);
    },
    productsOf: async (shopId) => read("shop_id = ?", shopId),

    save: async (shopId, existingId, p, newId = randomUUID()) =>
      inTransaction(db, () => {
        const id = existingId ?? newId;
        if (existingId) {
          const old = db
            .prepare("SELECT version FROM products WHERE id = ? AND shop_id = ? AND removed = 0")
            .get(id, shopId) as { version: number } | undefined;
          if (!old) return { ok: false, error: "not_found" };
          if (old.version !== p.version) return { ok: false, error: "changed" };
          db.prepare(
            `UPDATE products SET name = ?, category = ?, cut = ?, color = ?, price_rwf = ?,
             stretch_percent = ?, tolerance_cm = ?, paused = 0, version = version + 1 WHERE id = ?`,
          ).run(
            p.name,
            p.category,
            p.cut,
            p.color,
            p.priceRwf,
            p.stretchPercent,
            SEWING_TOLERANCE_CM,
            id,
          );
          db.prepare("DELETE FROM sizes WHERE product_id = ?").run(id);
        } else {
          db.prepare(
            `INSERT INTO products (id, shop_id, name, category, cut, color, price_rwf,
             stretch_percent, tolerance_cm) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          ).run(
            id,
            shopId,
            p.name,
            p.category,
            p.cut,
            p.color,
            p.priceRwf,
            p.stretchPercent,
            SEWING_TOLERANCE_CM,
          );
        }
        const add = db.prepare(
          `INSERT INTO sizes (product_id, label, position, stock, bust, waist, hip, shoulder, inseam)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        p.sizes.forEach(({ label, stock, cm }, i) =>
          add.run(
            id,
            label,
            i,
            stock,
            cm.bust ?? null,
            cm.waist ?? null,
            cm.hip ?? null,
            cm.shoulder ?? null,
            cm.inseam ?? null,
          ),
        );
        return { ok: true, id };
      }),

    setPhoto: async (shopId, id, photo) =>
      db
        .prepare(
          `UPDATE products SET photo = ?, photo_type = ?, photo_id = ?
           WHERE id = ? AND shop_id = ? AND removed = 0`,
        )
        .run(photo.bytes, photo.type, randomUUID(), id, shopId).changes === 1,
    remove: async (shopId, id) =>
      db
        .prepare(
          `UPDATE products SET removed = 1, photo = NULL, photo_id = NULL
           WHERE id = ? AND shop_id = ? AND removed = 0`,
        )
        .run(id, shopId).changes === 1,
  };
}
