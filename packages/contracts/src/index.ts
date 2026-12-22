import { CATEGORIES, CUTS, PLAUSIBLE_CM, POINTS, REQUIRED_POINTS } from "@womirror/fit-engine";
import { z } from "zod";

const cm = z.number().positive().max(400).optional();

export const garmentPoints = z.object({
  bust: cm,
  waist: cm,
  hip: cm,
  shoulder: cm,
  inseam: cm,
});

export const productSize = z.object({
  label: z.string().trim().min(1).max(8),
  stock: z.number().int().min(0).max(9999),
  cm: garmentPoints,
});

const productFacts = {
  name: z.string().trim().min(1).max(120),
  category: z.enum(CATEGORIES),
  cut: z.enum(CUTS),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  /** Whole Rwandan francs. RWF has no cents. */
  priceRwf: z.number().int().positive().max(10_000_000),
  sizes: z.array(productSize).min(1).max(20),
};

export const product = z.object({
  id: z.string().min(1),
  shopId: z.string().min(1),
  ...productFacts,
  stretchPercent: z.number().min(0).max(100),
  toleranceCm: z.number().min(0).max(5),
  /** Address of the picture on our server, or null. */
  photo: z.string().startsWith("/api/").nullable(),
  /** True after a buyer said that a proven fit was wrong. Nobody can order until it is measured again. */
  paused: z.boolean(),
});
export type Product = z.infer<typeof product>;

/** A shop also sees the version, so two people cannot overwrite each other's changes. */
export const deskProduct = product.extend({ version: z.number().int() });
export type DeskProduct = z.infer<typeof deskProduct>;

/**
 * What a shop may send. Stricter than what we read, because one wrong number here gives a wrong FITS.
 * The shop cannot choose the sewing tolerance: a promise of "our sizes are exact" is not proof.
 */
export const productInput = z
  .strictObject({
    ...productFacts,
    stretchPercent: z.number().min(0).max(40),
    /** The version she was looking at. 0 for a new garment. */
    version: z.number().int().min(0),
  })
  .superRefine((p, ctx) => {
    const wrong = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });
    const labels = new Set<string>();
    p.sizes.forEach((size, i) => {
      if (labels.has(size.label)) wrong(["sizes", i, "label"], "same_label_twice");
      labels.add(size.label);
      for (const point of REQUIRED_POINTS[p.category]) {
        const value = size.cm[point];
        const [low, high] = PLAUSIBLE_CM[point];
        // A loose garment may be much wider than any body, but never narrower than the smallest one.
        if (value === undefined) wrong(["sizes", i, "cm", point], "missing");
        else if (value < low || value > high * 1.3)
          wrong(["sizes", i, "cm", point], "not_plausible");
      }
      const smaller = p.sizes[i - 1];
      for (const point of POINTS) {
        const [before, now] = [smaller?.cm[point], size.cm[point]];
        // Sizes go from small to large. If a number goes down, somebody typed it in the wrong box.
        if (before !== undefined && now !== undefined && now < before)
          wrong(["sizes", i, "cm", point], "smaller_than_size_before");
      }
    });
  });
export const productSaved = z.object({ id: z.string() });
export type ProductInput = z.input<typeof productInput>;

export const shop = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  district: z.string().min(1),
  isDemo: z.boolean(),
});
export type Shop = z.infer<typeof shop>;

export const catalog = z.object({ shops: z.array(shop), products: z.array(product) });
export type Catalog = z.infer<typeof catalog>;

/** Rwandan mobile numbers: 072, 073, 078 or 079, with or without +250. Stored as +250... */
export const rwandaPhone = z
  .string()
  .transform((s) => s.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^(?:\+?250|0)7[2389]\d{7}$/))
  .transform((s) => `+250${s.slice(-9)}`);

const buyer = {
  name: z.string().trim().min(2).max(80),
  phone: rwandaPhone,
};
const orderBase = {
  /** Made by the client. Sending the same id twice creates one order. */
  id: z.uuid(),
  productId: z.string().min(1).max(64),
  size: z.string().min(1).max(8),
};
const rulesVersion = z.string().min(1).max(32);

/**
 * No price and no body measurements here, on purpose: the server looks up the price,
 * and measurements never leave the phone (docs/adr/0003).
 *
 * "delivery" needs a proven fit. "try_in_shop" is the honest answer when the fit is not proven:
 * the shop puts the garment aside, and she decides with her own eyes (docs/adr/0009).
 */
export const orderRequest = z.discriminatedUnion("kind", [
  z.strictObject({
    ...orderBase,
    kind: z.literal("delivery"),
    fit: z.strictObject({ verdict: z.literal("FITS"), rulesVersion }),
    customer: z.strictObject({ ...buyer, address: z.string().trim().min(5).max(200) }),
  }),
  z.strictObject({
    ...orderBase,
    kind: z.literal("try_in_shop"),
    fit: z.strictObject({ verdict: z.enum(["FITS", "NOT_SURE"]), rulesVersion }),
    customer: z.strictObject(buyer),
  }),
]);
export type OrderRequest = z.input<typeof orderRequest>;

export const ORDER_KINDS = ["delivery", "try_in_shop"] as const;
export type OrderKind = (typeof ORDER_KINDS)[number];

export const ORDER_STATUSES = [
  "received",
  "confirmed",
  "on_the_way",
  "delivered",
  "returned",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** The only steps a shop may take. "delivered" means she has it: at home, or bought in the shop. */
export const NEXT_STATUS: Record<OrderKind, Record<OrderStatus, readonly OrderStatus[]>> = {
  delivery: {
    received: ["confirmed", "cancelled"],
    confirmed: ["on_the_way", "cancelled"],
    on_the_way: ["delivered", "cancelled"],
    delivered: ["returned"],
    returned: [],
    cancelled: [],
  },
  try_in_shop: {
    received: ["confirmed", "cancelled"],
    confirmed: ["delivered", "cancelled"],
    on_the_way: [],
    delivered: ["returned"],
    returned: [],
    cancelled: [],
  },
};

export const FEEDBACK = ["good", "too_small", "too_big"] as const;
export type Feedback = (typeof FEEDBACK)[number];

/** She can judge the fit only after she has worn it. */
export const canGiveFeedback = (kind: OrderKind, status: OrderStatus): boolean =>
  status === "delivered" ||
  status === "returned" ||
  (kind === "try_in_shop" && status === "cancelled");

/** What anyone holding the order's secret id may see. No name, phone or address. */
export const orderView = z.object({
  id: z.uuid(),
  kind: z.enum(ORDER_KINDS),
  status: z.enum(ORDER_STATUSES),
  productId: z.string(),
  productName: z.string(),
  size: z.string(),
  shopName: z.string(),
  totalRwf: z.number().int(),
  isDemo: z.boolean(),
  createdAt: z.string(),
  feedback: z.enum(FEEDBACK).nullable(),
});
export type OrderView = z.infer<typeof orderView>;

/** What the shop sees, to be able to bring it. */
export const deskOrder = orderView.extend({
  customer: z.object({ name: z.string(), phone: z.string(), address: z.string() }),
});
export type DeskOrder = z.infer<typeof deskOrder>;

export const deskState = z.object({
  shop,
  products: z.array(deskProduct),
  orders: z.array(deskOrder),
});
export type DeskState = z.infer<typeof deskState>;

/** Things we count. Only the name is sent: never who, where or which body. */
export const EVENTS = [
  "first_open",
  "back_in_week_4",
  "opened_from_look",
  "scan_started",
  "scan_done",
  "look_made",
  "look_shared",
] as const;
export const eventRequest = z.strictObject({ name: z.enum(EVENTS) });
export type EventName = (typeof EVENTS)[number];

/** An encrypted look on its way from a shop mirror to her phone (docs/adr/0010). */
export const HANDOFF_MAX_BYTES = 8 * 1024 * 1024;
export const HANDOFF_MINUTES = 10;
export const handoffReceipt = z.object({ id: z.uuid() });

export const PHOTO_MAX_BYTES = 400 * 1024;
