import { canGiveFeedback, FEEDBACK, type OrderView } from "@womirror/contracts";
import { useEffect, useState } from "react";
import { formatRwf, useText } from "../shared/i18n";
import { fetchOrder, sendFeedback } from "./api";
import { statusText } from "./order-status";

export function MyOrders({ ids }: { ids: string[] }) {
  const t = useText();
  const [orders, setOrders] = useState<OrderView[] | "loading" | "failed">("loading");
  const list = ids.join();
  useEffect(() => {
    let here = true;
    Promise.all(list.split(",").filter(Boolean).map(fetchOrder)).then(
      (found) => here && setOrders(found.filter((o) => o !== null)),
      () => here && setOrders("failed"),
    );
    return () => {
      here = false;
    };
  }, [list]);

  return (
    <section className="page">
      <a href="#/shop">{t("shop.back")}</a>
      <h1>{t("shop.orders")}</h1>
      {orders === "loading" && <p role="status">{t("shop.loading")}</p>}
      {orders === "failed" && <p role="alert">{t("orders.failed")}</p>}
      {Array.isArray(orders) && orders.length === 0 && <p>{t("orders.empty")}</p>}
      {Array.isArray(orders) && orders.length > 0 && (
        <ul className="orders">
          {orders.map((o) => (
            <li key={o.id}>
              <OrderCard
                order={o}
                onChange={(next) => setOrders(orders.map((x) => (x.id === next.id ? next : x)))}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function OrderCard({ order, onChange }: { order: OrderView; onChange(o: OrderView): void }) {
  const t = useText();
  const [state, setState] = useState<"ready" | "sending" | "failed">("ready");
  return (
    <>
      <h2>
        {order.productName} · {order.size}
      </h2>
      <p>
        {order.shopName} · {formatRwf(order.totalRwf)} · {t(`kind.${order.kind}`)}
      </p>
      <p className={`status ${order.status}`}>{t(statusText(order.kind, order.status))}</p>
      {order.feedback ? (
        <p role="status">
          {t(`feedback.${order.feedback}`)}. {t("orders.thanks")}
        </p>
      ) : (
        canGiveFeedback(order.kind, order.status) && (
          <fieldset className="ask" disabled={state === "sending"}>
            <legend>{t("orders.ask", { size: order.size })}</legend>
            {FEEDBACK.map((answer) => (
              <button
                key={answer}
                onClick={() => {
                  setState("sending");
                  sendFeedback(order.id, answer).then(
                    (next) => {
                      setState("ready");
                      onChange(next);
                    },
                    () => setState("failed"),
                  );
                }}
              >
                {t(`feedback.${answer}`)}
              </button>
            ))}
            {state === "failed" && (
              <p className="error" role="alert">
                {t("desk.failed")}
              </p>
            )}
          </fieldset>
        )
      )}
    </>
  );
}
