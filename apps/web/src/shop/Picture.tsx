import type { Product } from "@womirror/contracts";
import { useText } from "../shared/i18n";
import { Silhouette } from "./Silhouette";

/** The shop's photo, or a drawing in the right shape and colour until there is one. */
export function Picture({ product }: { product: Product }) {
  const t = useText();
  return product.photo ? (
    <img
      className="picture"
      src={product.photo}
      alt={t("shop.photo", { name: product.name })}
      loading="lazy"
    />
  ) : (
    <Silhouette category={product.category} color={product.color} />
  );
}
