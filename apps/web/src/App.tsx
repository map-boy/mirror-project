import type { Catalog } from "@womirror/contracts";
import { adviseSize, type Body, type SizeAdvice } from "@womirror/fit-engine";
import { LOCALES, pickLocale, type Locale } from "@womirror/i18n";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FitPage } from "./fit/FitPage";
import { Mirror } from "./mirror/Mirror";
import { LocaleContext, useText } from "./shared/i18n";
import { parseBody, type Session } from "./shared/session";
import { useHash } from "./shared/use-hash";
import { fetchCatalog } from "./shop/api";
import { ProductPage } from "./shop/ProductPage";
import { Shop } from "./shop/Shop";

export function App({ session }: { session: Session }) {
  const [locale, setLocale] = useState<Locale>(() =>
    pickLocale([session.get("locale") ?? "", ...navigator.languages]),
  );
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return (
    <LocaleContext value={locale}>
      <Screens
        session={session}
        locale={locale}
        onLocale={(next) => {
          session.set("locale", next);
          setLocale(next);
        }}
      />
    </LocaleContext>
  );
}

interface ScreensProps {
  session: Session;
  locale: Locale;
  onLocale(locale: Locale): void;
}

function Screens({ session, locale, onLocale }: ScreensProps) {
  const t = useText();
  const [tab = "mirror", id] = useHash();
  const [adult, setAdult] = useState(() => session.get("adult") === "yes");
  const [body, setBody] = useState<Body | null>(() => parseBody(session.get("body")));
  const [height, setHeight] = useState(() => session.get("height") ?? "");
  const [catalog, setCatalog] = useState<Catalog | "loading" | "failed">("loading");

  const load = useCallback((signal?: AbortSignal) => {
    fetchCatalog(signal).then(setCatalog, () => {
      if (!signal?.aborted) setCatalog("failed");
    });
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const advice = useMemo(() => {
    const all = new Map<string, SizeAdvice>();
    if (body && typeof catalog === "object") {
      for (const p of catalog.products) all.set(p.id, adviseSize(body, p, p.sizes));
    }
    return all;
  }, [body, catalog]);
  const product =
    typeof catalog === "object" ? catalog.products.find((p) => p.id === id) : undefined;

  const language = (
    <label className="language">
      <span className="visually-hidden">{t("lang.label")}</span>
      <select value={locale} onChange={(e) => onLocale(e.target.value as Locale)}>
        {Object.entries(LOCALES).map(([code, name]) => (
          <option key={code} value={code} lang={code}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );

  if (!adult) {
    return (
      <>
        <header>
          <span className="logo">WoMirror</span>
          {language}
        </header>
        <main className="mirror-closed">
          <div className="glass">
            <h1>{t("welcome.title")}</h1>
            <p>{t("welcome.body")}</p>
            <button
              className="primary"
              onClick={() => {
                session.set("adult", "yes");
                setAdult(true);
              }}
            >
              {t("welcome.accept")}
            </button>
          </div>
        </main>
      </>
    );
  }

  const tabs = ["mirror", "fit", "shop"] as const;
  return (
    <>
      <header>
        <span className="logo">WoMirror</span>
        {language}
      </header>
      <main>
        {tab === "fit" ? (
          <FitPage
            body={body}
            height={height}
            onHeight={(next) => {
              session.set("height", next);
              setHeight(next);
            }}
            onSave={(next) => {
              session.set("body", JSON.stringify(next));
              setBody(next);
            }}
            onClear={() => {
              session.set("body", "");
              session.set("height", "");
              setHeight("");
              setBody(null);
            }}
          />
        ) : tab === "shop" ? (
          typeof catalog === "string" ? (
            <section className="page">
              <h1>{t("shop.title")}</h1>
              <p role="status">{t(catalog === "failed" ? "shop.error" : "shop.loading")}</p>
              {catalog === "failed" && (
                <button
                  onClick={() => {
                    setCatalog("loading");
                    load();
                  }}
                >
                  {t("mirror.again")}
                </button>
              )}
            </section>
          ) : product ? (
            <ProductPage
              key={product.id}
              product={product}
              shop={catalog.shops.find((s) => s.id === product.shopId)}
              advice={advice.get(product.id)}
            />
          ) : (
            <Shop catalog={catalog} advice={advice} measured={body !== null} />
          )
        ) : (
          <Mirror product={product} advice={product && advice.get(product.id)} />
        )}
      </main>
      <nav>
        {tabs.map((name) => (
          <a key={name} href={`#/${name}`} aria-current={tab === name ? "page" : undefined}>
            {t(`nav.${name}`)}
          </a>
        ))}
      </nav>
    </>
  );
}
