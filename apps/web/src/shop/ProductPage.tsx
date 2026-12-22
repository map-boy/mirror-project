import type { OrderKind, Product, Shop } from "@womirror/contracts";
import { RULES_VERSION, type SizeAdvice } from "@womirror/fit-engine";
import { useState } from "react";
import { sizeToShow } from "../fit/overall";
import { Verdict } from "../fit/Verdict";
import { formatRwf, useText } from "../shared/i18n";
import { OrderForm } from "./OrderForm";
import { Picture } from "./Picture";

interface Props {
  product: Product;
  shop: Shop | undefined;
  advice: SizeAdvice | undefined;
  kiosk: boolean;
  onOrdered(id: string): void;
}

export function ProductPage({ product, shop, advice, kiosk, onOrdered }: Props) {
  const t = useText();
  const [picked, setPicked] = useState(() =>
    sizeToShow(
      advice,
      product.sizes.map((s) => s.label),
    ),
  );
  const [ordering, setOrdering] = useState(false);
  const size = product.sizes.find((s) => s.label === picked);
  const result = advice?.bySize[picked];
  const verdict = result?.verdict ?? "NOT_SURE";
  const inStock = (size?.stock ?? 0) > 0;
  // Proven: we bring it. Not proven: she tries it on. Does not fit: no button at all.
  const kind: OrderKind = verdict === "FITS" ? "delivery" : "try_in_shop";
  const canOrder = verdict !== "DOES_NOT_FIT" && inStock;

  return (
    <section className="page product">
      <a href="#/shop">{t("shop.back")}</a>
      <Picture product={product} />
      <div>
        <h1>{product.name}</h1>
        <p>
          <strong>{formatRwf(product.priceRwf)}</strong>{" "}
          {shop && `· ${shop.name}, ${shop.district}`}
        </p>
        {product.paused && <p className="notice">{t("shop.paused")}</p>}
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
        {verdict === "DOES_NOT_FIT" && <p>{t("shop.blocked")}</p>}
        {canOrder && kind === "try_in_shop" && !product.paused && <p>{t("shop.notProven")}</p>}
        {!ordering && (
          <div className="actions">
            {canOrder && (
              <button className="primary" onClick={() => setOrdering(true)}>
                {t(kind === "delivery" ? "shop.buy" : "shop.visit", { size: picked })}
              </button>
            )}
            <a className="button" href={`#/mirror/${product.id}`}>
              {t("shop.try")}
            </a>
          </div>
        )}
        {ordering && canOrder && (
          <OrderForm
            key={picked}
            kind={kind}
            productId={product.id}
            size={picked}
            verdict={verdict}
            rulesVersion={result?.rulesVersion ?? RULES_VERSION}
            kiosk={kiosk}
            onOrdered={onOrdered}
          />
        )}
      </div>
    </section>
  );
}
