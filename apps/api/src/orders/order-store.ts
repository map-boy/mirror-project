import type { DeskOrder, Feedback, OrderKind, OrderStatus, OrderView } from "@womirror/contracts";

export interface NewOrder {
  id: string;
  shopId: string;
  productId: string;
  size: string;
  kind: OrderKind;
  totalRwf: number;
  verdict: string;
  rulesVersion: string;
  customer: { name: string; phone: string; address: string };
  createdAt: string;
}

export interface OrderStore {
  /** With a shop id, only that shop's order is found. */
  find(id: string, shopId?: string): Promise<DeskOrder | undefined>;
  ofShop(shopId: string): Promise<DeskOrder[]>;
  /** Orders from this phone that are not finished yet. */
  openCount(phone: string): Promise<number>;
  /** Takes one piece from stock and saves the order, together or not at all. False when sold out. */
  placeIfInStock(order: NewOrder): Promise<boolean>;
  /**
   * Moves this shop's order from one status to the next. False if somebody else moved it first.
   * A cancelled or returned piece goes back in stock.
   */
  move(
    shopId: string,
    id: string,
    from: OrderStatus,
    to: OrderStatus,
    now: string,
  ): Promise<boolean>;
  /** Saves her answer once. A wrong FITS pauses the garment until the shop measures it again. */
  giveFeedback(id: string, feedback: Feedback, pause: boolean): Promise<boolean>;
  /** Forgets who bought it, for orders finished before this date. The sale itself stays. */
  forgetBuyers(finishedBefore: string): Promise<number>;
}

/** Removes everything personal. For anyone who only holds the order id. */
export const withoutBuyer = ({ customer: _, ...view }: DeskOrder): OrderView => view;
