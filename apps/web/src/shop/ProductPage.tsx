import type { Product, Shop } from "@womirror/contracts";
import type { SizeAdvice } from "@womirror/fit-engine";
import { useState } from "react";
import { Verdict } from "../fit/Verdict";
import { formatRwf, useText } from "../shared/i18n";
import { OrderForm } from "./OrderForm";
import { Silhouette } from "./Silhouette";

interface Props {
  product: Product;
  shop: Shop | undefined;
  advice: SizeAdvice | undefined;
}

export function ProductPage({ product, shop, advice }: Props) {
  const t = useText();
  const [picked, setPicked] = useState(advice?.best ?? product.sizes[0]?.label ?? "");
  const [ordering, setOrdering] = useState(false);
  const size = product.sizes.find((s) => s.label === picked);
  const result = advice?.bySize[picked];
  const inStock = (size?.stock ?? 0) > 0;
  const canOrder = result?.verdict === "FITS" && inStock;

  return (
    <section className="page product">
      <a href="#/shop">{t("shop.back")}</a>
      <Silhouette category={product.category} color={product.color} />
      <div>
        <h1>{product.name}</h1>
        <p>
          <strong>{formatRwf(product.priceRwf)}</strong>{" "}
          {shop && `· ${shop.name}, ${shop.district}`}
        </p>
        <fieldset className="sizes">
          <legend>{t("shop.size")}</legend>
          {product.sizes.map((s) => (
            <label key={s.label} className={advice?.bySize[s.label]?.verdict}>
              <input
                type="radio"
                name="size"
                checked={s.label === picked}
                onChange={() => {
                  setPicked(s.label);
                  setOrdering(false);
                }}
              />
              {s.label}
            </label>
          ))}
        </fieldset>
        {result ? (
          <div className="result" aria-live="polite">
            <Verdict verdict={result.verdict} />
            {result.measurementsTooOld && <p>{t("reason.old")}</p>}
            <dl>
              {result.points.map((p) => (
                <div key={p.point}>
                  <dt>{t(`fit.${p.point}`)}</dt>
                  <dd className={p.verdict}>
                    {t(`reason.${p.reason}`)}
                    {p.easeCm !== undefined && ` (${p.easeCm > 0 ? "+" : ""}${p.easeCm} cm)`}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : (
          <p>
            <a href="#/fit">{t("shop.needFit")}</a>
          </p>
        )}
        {!inStock && <p>{t("shop.soldOut")}</p>}
        {!ordering && (
          <div className="actions">
            <a className="button" href={`#/mirror/${product.id}`}>
              {t("shop.try")}
            </a>
            <button
              className="primary"
              disabled={!canOrder}
              aria-describedby={canOrder ? undefined : "blocked"}
              onClick={() => setOrdering(true)}
            >
              {t("shop.buy", { size: picked })}
            </button>
          </div>
        )}
        {!canOrder && <p id="blocked">{t("shop.blocked")}</p>}
        {ordering && canOrder && result && (
          <OrderForm
            key={picked}
            productId={product.id}
            size={picked}
            rulesVersion={result.rulesVersion}
          />
        )}
      </div>
    </section>
  );
}
