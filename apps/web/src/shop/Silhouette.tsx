import type { Category } from "@womirror/fit-engine";

const SHAPES: Record<Category, string> = {
  dress: "M38 12 46 16Q50 21 54 16L62 12 72 28 64 34 62 56 76 112H24L38 56 36 34 28 28Z",
  top: "M34 26 44 22Q50 30 56 22L66 26 82 50 72 57 66 50V96H34V50L28 57 18 50Z",
  skirt: "M36 26H64L66 40 72 104H28L34 40Z",
  trousers: "M34 14H66L76 112H56L50 46 44 112H24Z",
};

/** Stands in for a product photo until real shops send pictures. */
export function Silhouette({ category, color }: { category: Category; color: string }) {
  return (
    <svg viewBox="0 0 100 124" aria-hidden="true" className="silhouette">
      <path
        d={SHAPES[category]}
        fill={color}
        stroke="#15110f"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
