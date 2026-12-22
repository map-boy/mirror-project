import type { DeskOrder } from "@womirror/contracts";
import { inTransaction, type Db } from "../db/open";
import type { OrderStore } from "./order-store";

interface OrderRow {
  id: string;
  kind: DeskOrder["kind"];
  status: DeskOrder["status"];
  product_id: string;
  product_name: string;
  size: string;
  shop_name: string;
  total_rwf: number;
  is_demo: number;
  created_at: string;
  feedback: DeskOrder["feedback"];
  customer_name: string;
  customer_phone: string;
  customer_address: string;
}

const SELECT = `SELECT orders.*, products.name AS product_name, shops.name AS shop_name, shops.is_demo
  FROM orders JOIN products ON products.id = product_id JOIN shops ON shops.id = orders.shop_id`;
const OPEN = "('received', 'confirmed', 'on_the_way')";

const toOrder = (r: OrderRow): DeskOrder => ({
  id: r.id,
  kind: r.kind,
  status: r.status,
  productId: r.product_id,
  productName: r.product_name,
  size: r.size,
  shopName: r.shop_name,
  totalRwf: r.total_rwf,
  isDemo: r.is_demo === 1,
  createdAt: r.created_at,
  feedback: r.feedback,
  customer: { name: r.customer_name, phone: r.customer_phone, address: r.customer_address },
});

export function sqliteOrders(db: Db): OrderStore {
  const changeStock = (productId: string, size: string, by: 1 | -1) => {
    const changed =
      db
        .prepare(
          "UPDATE sizes SET stock = stock + ? WHERE product_id = ? AND label = ? AND stock + ? >= 0",
        )
        .run(by, productId, size, by).changes === 1;
    // A new version tells an open edit form that its stock number is old.
    if (changed)
      db.prepare("UPDATE products SET version = version + 1 WHERE id = ?").run(productId);
    return changed;
  };

  return {
    find: async (id, shopId) => {
      const row = db
        .prepare(`${SELECT} WHERE orders.id = ? AND (? IS NULL OR orders.shop_id = ?)`)
        .get(id, shopId ?? null, shopId ?? null) as OrderRow | undefined;
      return row && toOrder(row);
    },
    ofShop: async (shopId) =>
      (
        db
          .prepare(`${SELECT} WHERE orders.shop_id = ? ORDER BY orders.created_at DESC LIMIT 200`)
          .all(shopId) as unknown as OrderRow[]
      ).map(toOrder),
    openCount: async (phone) =>
      (
        db
          .prepare(
            `SELECT count(*) AS n FROM orders WHERE customer_phone = ? AND status IN ${OPEN}`,
          )
          .get(phone) as { n: number }
      ).n,

    placeIfInStock: async (o) =>
      inTransaction(db, () => {
        if (!changeStock(o.productId, o.size, -1)) return false;
        db.prepare(
          `INSERT INTO orders (id, shop_id, product_id, size, kind, status, total_rwf, verdict,
           rules_version, customer_name, customer_phone, customer_address, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'received', ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          o.id,
          o.shopId,
          o.productId,
          o.size,
          o.kind,
          o.totalRwf,
          o.verdict,
          o.rulesVersion,
          o.customer.name,
          o.customer.phone,
          o.customer.address,
          o.createdAt,
          o.createdAt,
        );
        return true;
      }),

    move: async (shopId, id, from, to, now) =>
      inTransaction(db, () => {
        const row = db
          .prepare(
            `UPDATE orders SET status = ?, updated_at = ?
             WHERE id = ? AND shop_id = ? AND status = ? RETURNING product_id, size`,
          )
          .get(to, now, id, shopId, from) as { product_id: string; size: string } | undefined;
        if (!row) return false;
        if (to === "cancelled" || to === "returned") changeStock(row.product_id, row.size, 1);
        return true;
      }),

    giveFeedback: async (id, feedback, pause) =>
      inTransaction(db, () => {
        const row = db
          .prepare(
            "UPDATE orders SET feedback = ? WHERE id = ? AND feedback IS NULL RETURNING product_id",
          )
          .get(feedback, id) as { product_id: string } | undefined;
        if (!row) return false;
        if (pause)
          db.prepare("UPDATE products SET paused = 1, version = version + 1 WHERE id = ?").run(
            row.product_id,
          );
        return true;
      }),

    forgetBuyers: async (before) =>
      Number(
        db
          .prepare(
            `UPDATE orders SET customer_name = '', customer_phone = '', customer_address = ''
             WHERE status NOT IN ${OPEN} AND updated_at < ? AND customer_phone <> ''`,
          )
          .run(before).changes,
      ),
  };
}
