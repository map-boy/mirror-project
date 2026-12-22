import type { Catalog } from "@womirror/contracts";
import { adviseSize, type Body, type SizeAdvice } from "@womirror/fit-engine";
import { LOCALES, pickLocale, type Locale } from "@womirror/i18n";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { FitPage } from "./fit/FitPage";
import { distrust } from "./fit/overall";
import { SizePage } from "./handoff/SizePage";
import { TakePage } from "./handoff/TakePage";
import { Mirror } from "./mirror/Mirror";
import { LocaleContext, useText } from "./shared/i18n";
import { parseBody, type Session } from "./shared/session";
import { useHash } from "./shared/use-hash";
import { fetchCatalog } from "./shop/api";
import { readOrderIds, rememberOrder } from "./shop/my-orders";
import { MyOrders } from "./shop/MyOrders";
import { ProductPage } from "./shop/ProductPage";
import { Shop } from "./shop/Shop";

// Shops load the desk. Buyers on slow internet never download it.
const Desk = lazy(() => import("./desk/Desk"));

export function App({ session, kiosk }: { session: Session; kiosk: boolean }) {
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
        kiosk={kiosk}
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
  kiosk: boolean;
  locale: Locale;
  onLocale(locale: Locale): void;
}

function Screens({ session, kiosk, locale, onLocale }: ScreensProps) {
  const t = useText();
  const [tab = "mirror", id, code] = useHash();
  const [adult, setAdult] = useState(() => session.get("adult") === "yes");
  const [body, setBody] = useState<Body | null>(() => parseBody(session.get("body")));
  const [height, setHeight] = useState(() => session.get("height") ?? "");
  const [orderIds, setOrderIds] = useState(() => readOrderIds(session));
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
      for (const p of catalog.products) {
        const honest = adviseSize(body, p, p.sizes);
        all.set(p.id, p.paused ? distrust(honest) : honest);
      }
    }
    return all;
  }, [body, catalog]);
  const save = useCallback(
    (next: Body) => {
      session.set("body", JSON.stringify(next));
      setBody(next);
    },
    [session],
  );
  const remember = useCallback(
    (orderId: string) => {
      rememberOrder(session, orderId);
      setOrderIds(readOrderIds(session));
    },
    [session],
  );
  const opened = useCallback(() => session.set("mirror", "yes"), [session]);
  // A QR code from a shop mirror opens "#/orders/<id>". Her phone keeps the id, the address forgets it.
  useEffect(() => {
    if (!adult || tab !== "orders" || !id) return;
    remember(id);
    window.location.replace("#/orders");
  }, [adult, tab, id, remember]);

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

  if (tab === "desk" && !kiosk) {
    return (
      <>
        <header>
          <span className="logo">WoMirror</span>
          {language}
        </header>
        <main>
          <Suspense fallback={<p className="page">{t("shop.loading")}</p>}>
            <Desk session={session} />
          </Suspense>
        </main>
      </>
    );
  }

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
            kiosk={kiosk}
            body={body}
            height={height}
            onHeight={(next) => {
              session.set("height", next);
              setHeight(next);
            }}
            onSave={save}
            onClear={() => {
              session.set("body", "");
              session.set("height", "");
              setHeight("");
              setBody(null);
            }}
          />
        ) : tab === "take" && id && code ? (
          <TakePage id={id} code={code} />
        ) : tab === "size" && id ? (
          <SizePage code={id} onSave={save} />
        ) : tab === "orders" ? (
          <MyOrders ids={orderIds} />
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
              kiosk={kiosk}
              onOrdered={remember}
            />
          ) : (
            <Shop
              catalog={catalog}
              advice={advice}
              measured={body !== null}
              hasOrders={orderIds.length > 0}
              kiosk={kiosk}
            />
          )
        ) : (
          <Mirror
            product={product}
            shopName={
              typeof catalog === "object"
                ? catalog.shops.find((s) => s.id === product?.shopId)?.name
                : undefined
            }
            advice={product && advice.get(product.id)}
            kiosk={kiosk}
            openNow={session.get("mirror") === "yes"}
            onOpened={opened}
          />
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
