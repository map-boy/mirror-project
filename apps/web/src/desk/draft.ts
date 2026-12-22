import { productInput, type DeskProduct, type ProductInput } from "@womirror/contracts";
import {
  CIRCUMFERENCES,
  REQUIRED_POINTS,
  type Category,
  type Cut,
  type Point,
} from "@womirror/fit-engine";

/** What the shop types. Text, because half-typed numbers are not numbers yet. */
export interface SizeDraft {
  /** Only for React: keeps the right boxes together when a size is removed. */
  row: string;
  label: string;
  stock: string;
  /** Round points are typed as the flat width. We double them. */
  typed: Partial<Record<Point, string>>;
}
export interface Draft {
  name: string;
  category: Category;
  cut: Cut;
  color: string;
  price: string;
  stretch: number;
  version: number;
  sizes: SizeDraft[];
}

export const isFlat = (point: Point) => CIRCUMFERENCES.includes(point);
const toNumber = (text: string | undefined) =>
  text?.trim() ? Number(text.trim().replace(",", ".")) : undefined;

/** The full way round in cm, or undefined while there is no number. */
export function fullCm(point: Point, typed: string | undefined): number | undefined {
  const value = toNumber(typed);
  if (value === undefined || !Number.isFinite(value)) return undefined;
  return isFlat(point) ? value * 2 : value;
}

export const emptySize = (label = ""): SizeDraft => ({
  row: crypto.randomUUID(),
  label,
  stock: "1",
  typed: {},
});

export const emptyDraft = (): Draft => ({
  name: "",
  category: "dress",
  cut: "regular",
  color: "#a8321f",
  price: "",
  stretch: 0,
  version: 0,
  sizes: [emptySize("S"), emptySize("M"), emptySize("L")],
});

export const draftOf = (p: DeskProduct): Draft => ({
  name: p.name,
  category: p.category,
  cut: p.cut,
  color: p.color,
  price: String(p.priceRwf),
  stretch: p.stretchPercent,
  version: p.version,
  sizes: p.sizes.map((s) => ({
    ...emptySize(s.label),
    stock: String(s.stock),
    typed: Object.fromEntries(
      Object.entries(s.cm)
        .filter(([, v]) => v !== undefined)
        .map(([point, v]) => [point, String(isFlat(point as Point) ? v! / 2 : v)]),
    ),
  })),
});

/** Problems by place, such as "sizes.0.cm.waist". The server runs the same check again. */
export type Problems = Record<string, string>;

export function readDraft(d: Draft): { input: ProductInput } | { problems: Problems } {
  const input: ProductInput = {
    name: d.name,
    category: d.category,
    cut: d.cut,
    color: d.color,
    priceRwf: toNumber(d.price) ?? NaN,
    stretchPercent: d.stretch,
    version: d.version,
    sizes: d.sizes.map((s) => ({
      label: s.label,
      stock: toNumber(s.stock) ?? NaN,
      // Only the points this kind of garment needs. Old numbers of another kind are dropped.
      cm: Object.fromEntries(
        REQUIRED_POINTS[d.category].map((point) => [point, fullCm(point, s.typed[point])]),
      ),
    })),
  };
  const result = productInput.safeParse(input);
  if (result.success) return { input };
  const problems: Problems = {};
  for (const issue of result.error.issues) problems[issue.path.join(".")] ??= issue.message;
  return { problems };
}
