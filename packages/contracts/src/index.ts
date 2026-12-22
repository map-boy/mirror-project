import { CATEGORIES, CUTS } from "@womirror/fit-engine";
import { z } from "zod";

const cm = z.number().positive().max(400).optional();

export const garmentPoints = z.object({
  bust: cm,
  waist: cm,
  hip: cm,
  shoulder: cm,
  inseam: cm,
});

export const product = z.object({
  id: z.string().min(1),
  shopId: z.string().min(1),
  name: z.string().min(1).max(120),
  category: z.enum(CATEGORIES),
  cut: z.enum(CUTS),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  /** Whole Rwandan francs. RWF has no cents. */
  priceRwf: z.number().int().positive(),
  stretchPercent: z.number().min(0).max(100),
  toleranceCm: z.number().min(0).max(5),
  sizes: z
    .array(
      z.object({
        label: z.string().min(1).max(8),
        stock: z.number().int().min(0),
        cm: garmentPoints,
      }),
    )
    .min(1),
});
export type Product = z.infer<typeof product>;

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

/**
 * No price and no body measurements here, on purpose: the server looks up the price,
 * and measurements never leave the phone (docs/app/adr/0003).
 */
export const orderRequest = z.strictObject({
  /** Made by the client. Sending the same id twice creates one order. */
  id: z.uuid(),
  productId: z.string().min(1).max(64),
  size: z.string().min(1).max(8),
  fit: z.strictObject({ verdict: z.literal("FITS"), rulesVersion: z.string().min(1).max(32) }),
  customer: z.strictObject({
    name: z.string().trim().min(2).max(80),
    phone: rwandaPhone,
    address: z.string().trim().min(5).max(200),
  }),
  payment: z.literal("cash_on_delivery"),
});
export type OrderRequest = z.input<typeof orderRequest>;

export const orderReceipt = z.object({
  id: z.uuid(),
  status: z.literal("received"),
  totalRwf: z.number().int(),
});
export type OrderReceipt = z.infer<typeof orderReceipt>;
