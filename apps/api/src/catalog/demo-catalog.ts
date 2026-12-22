import { catalog, type Product } from "@womirror/contracts";

/** Invented data so the app can be tried. Not real shops, stock or prices. */
const LABELS = ["XS", "S", "M", "L", "XL"];

type Points = Product["sizes"][number]["cm"];

/** Builds a size run from the M garment. Circumferences grow 4 cm per size. */
function sizes(medium: Points, stock: number[]): Product["sizes"] {
  return LABELS.map((label, i) => {
    const step = i - 2;
    const round = (v: number | undefined) => (v === undefined ? undefined : v + step * 4);
    return {
      label,
      stock: stock[i] ?? 0,
      cm: {
        bust: round(medium.bust),
        waist: round(medium.waist),
        hip: round(medium.hip),
        shoulder: medium.shoulder === undefined ? undefined : medium.shoulder + step,
        inseam: medium.inseam,
      },
    };
  });
}

export const demoCatalog = catalog.parse({
  shops: [
    { id: "demo-a", name: "Demo Shop A", district: "Nyarugenge", isDemo: true },
    { id: "demo-b", name: "Demo Shop B", district: "Gasabo", isDemo: true },
    { id: "demo-c", name: "Demo Shop C", district: "Kicukiro", isDemo: true },
  ],
  products: [
    {
      id: "wrap-dress",
      shopId: "demo-a",
      name: "Wrap dress",
      category: "dress",
      cut: "regular",
      color: "#a8321f",
      priceRwf: 32000,
      stretchPercent: 0,
      toleranceCm: 1,
      sizes: sizes({ bust: 98, waist: 80, hip: 106, shoulder: 39 }, [2, 4, 5, 3, 1]),
    },
    {
      id: "jersey-dress",
      shopId: "demo-b",
      name: "Jersey dress",
      category: "dress",
      cut: "slim",
      color: "#1f4b46",
      priceRwf: 24000,
      stretchPercent: 25,
      toleranceCm: 1,
      sizes: sizes({ bust: 90, waist: 72, hip: 97, shoulder: 38 }, [3, 3, 3, 3, 0]),
    },
    {
      id: "linen-shirt",
      shopId: "demo-a",
      name: "Linen shirt",
      category: "top",
      cut: "loose",
      color: "#d9dcd8",
      priceRwf: 18000,
      stretchPercent: 0,
      toleranceCm: 1,
      sizes: sizes({ bust: 108, waist: 106, shoulder: 42 }, [2, 2, 6, 4, 2]),
    },
    {
      id: "fitted-top",
      shopId: "demo-c",
      name: "Fitted top",
      category: "top",
      cut: "slim",
      color: "#e0a526",
      priceRwf: 12000,
      stretchPercent: 15,
      toleranceCm: 1,
      sizes: sizes({ bust: 91, waist: 74, shoulder: 38 }, [5, 5, 0, 5, 5]),
    },
    {
      id: "pencil-skirt",
      shopId: "demo-b",
      name: "Pencil skirt",
      category: "skirt",
      cut: "slim",
      color: "#26221f",
      priceRwf: 16000,
      stretchPercent: 4,
      toleranceCm: 0.5,
      sizes: sizes({ waist: 74, hip: 102 }, [2, 3, 3, 2, 2]),
    },
    {
      id: "wide-trousers",
      shopId: "demo-c",
      name: "Wide trousers",
      category: "trousers",
      cut: "loose",
      color: "#5a3f73",
      priceRwf: 22000,
      stretchPercent: 4,
      toleranceCm: 0.5,
      // The shop has not measured the inside leg yet, so nobody can get a FITS on this one.
      sizes: sizes({ waist: 74, hip: 112 }, [1, 2, 2, 2, 1]),
    },
  ],
});
