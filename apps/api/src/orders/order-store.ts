export interface Order {
  id: string;
  productId: string;
  size: string;
  totalRwf: number;
  rulesVersion: string;
  customer: { name: string; phone: string; address: string };
  createdAt: string;
}

export interface OrderStore {
  find(id: string): Promise<Order | undefined>;
  /** Saves only if stock remains. Returns false when sold out. Must be atomic. */
  placeIfInStock(order: Order, stock: number): Promise<boolean>;
}

/** For the demo and tests only. Orders are lost on restart. Postgres replaces this. */
export function memoryOrders(): OrderStore {
  const orders = new Map<string, Order>();
  const count = (productId: string, size: string) =>
    [...orders.values()].filter((o) => o.productId === productId && o.size === size).length;
  return {
    find: async (id) => orders.get(id),
    placeIfInStock: async (order, stock) => {
      if (count(order.productId, order.size) >= stock) return false;
      orders.set(order.id, order);
      return true;
    },
  };
}
