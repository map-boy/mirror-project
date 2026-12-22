import type { Catalog } from "@womirror/contracts";
import type { SizeAdvice } from "@womirror/fit-engine";
import { useState } from "react";
import { overallVerdict } from "../fit/overall";
import { Verdict } from "../fit/Verdict";
import { formatRwf, useText } from "../shared/i18n";
import { Picture } from "./Picture";

interface Props {
  catalog: Catalog;
  advice: Map<string, SizeAdvice>;
  measured: boolean;
  hasOrders: boolean;
  kiosk: boolean;
}

export function Shop({ catalog, advice, measured, hasOrders, kiosk }: Props) {
  const t = useText();
  const [onlyFits, setOnlyFits] = useState(false);
  const [shopId, setShopId] = useState("");
  const products = catalog.products.filter(
    (p) =>
      (!shopId || p.shopId === shopId) &&
      (!onlyFits || overallVerdict(advice.get(p.id)) === "FITS"),
  );
  const nameOf = new Map(catalog.shops.map((s) => [s.id, s.name]));
  return (
    <section className="page wide">
      <h1>{t("shop.title")}</h1>
      {hasOrders && (
        <p>
          <a href="#/orders">{t("shop.orders")}</a>
        </p>
      )}
      {catalog.shops.some((s) => s.isDemo) && <p className="demo">{t("shop.demo")}</p>}
      <div className="filters">
        {catalog.shops.length > 1 && (
          <label className="filter">
            {t("shop.filter")}
            <select value={shopId} onChange={(e) => setShopId(e.target.value)}>
              <option value="">{t("shop.all")}</option>
              {catalog.shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}, {s.district}
                </option>
              ))}
            </select>
          </label>
        )}
        {measured ? (
          <label className="filter">
            <input
              type="checkbox"
              checked={onlyFits}
              onChange={(e) => setOnlyFits(e.target.checked)}
            />
            {t("shop.onlyFits")}
          </label>
        ) : (
          <p>
            <a href="#/fit">{t("shop.needFit")}</a>
          </p>
        )}
      </div>
      {products.length === 0 && <p role="status">{t("shop.empty")}</p>}
      <ul className="products">
        {products.map((p) => (
          <li key={p.id}>
            <a href={`#/shop/${p.id}`}>
              <Picture product={p} />
              <strong>{p.name}</strong>
              <span>
                {formatRwf(p.priceRwf)} · {nameOf.get(p.shopId)}
              </span>
              {measured && (
                <Verdict verdict={overallVerdict(advice.get(p.id))} size={advice.get(p.id)?.best} />
              )}
            </a>
          </li>
        ))}
      </ul>
      {!kiosk && (
        <p className="for-shops">
          <a href="#/desk">{t("shop.forShops")}</a>
        </p>
      )}
    </section>
  );
}
