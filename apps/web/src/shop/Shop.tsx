import type { Catalog } from "@womirror/contracts";
import type { SizeAdvice } from "@womirror/fit-engine";
import { useState } from "react";
import { overallVerdict } from "../fit/overall";
import { Verdict } from "../fit/Verdict";
import { formatRwf, useText } from "../shared/i18n";
import { Silhouette } from "./Silhouette";

interface Props {
  catalog: Catalog;
  advice: Map<string, SizeAdvice>;
  measured: boolean;
}

export function Shop({ catalog, advice, measured }: Props) {
  const t = useText();
  const [onlyFits, setOnlyFits] = useState(false);
  const products = catalog.products.filter(
    (p) => !onlyFits || overallVerdict(advice.get(p.id)) === "FITS",
  );
  return (
    <section className="page wide">
      <h1>{t("shop.title")}</h1>
      {catalog.shops.some((s) => s.isDemo) && <p className="demo">{t("shop.demo")}</p>}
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
      {products.length === 0 && <p role="status">{t("shop.empty")}</p>}
      <ul className="products">
        {products.map((p) => (
          <li key={p.id}>
            <a href={`#/shop/${p.id}`}>
              <Silhouette category={p.category} color={p.color} />
              <strong>{p.name}</strong>
              <span>{formatRwf(p.priceRwf)}</span>
              {measured && (
                <Verdict verdict={overallVerdict(advice.get(p.id))} size={advice.get(p.id)?.best} />
              )}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
