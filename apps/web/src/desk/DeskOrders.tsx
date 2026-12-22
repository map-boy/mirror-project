import { NEXT_STATUS, type DeskOrder, type OrderStatus } from "@womirror/contracts";
import { formatRwf, useText } from "../shared/i18n";
import { statusText } from "../shop/order-status";

interface Props {
  orders: DeskOrder[];
  onMove(id: string, status: OrderStatus): void;
}

export function DeskOrders({ orders, onMove }: Props) {
  const t = useText();
  if (orders.length === 0) return <p>{t("desk.noOrders")}</p>;
  return (
    <ul className="orders">
      {orders.map((o) => (
        <li key={o.id}>
          <h2>
            {o.productName} · {o.size}
          </h2>
          <p>
            {t(`kind.${o.kind}`)} · {formatRwf(o.totalRwf)} · {o.createdAt.slice(0, 10)}
          </p>
          {o.customer.phone && (
            <p>
              {o.customer.name}
              {o.customer.address && `, ${o.customer.address}`}
              <br />
              <a href={`tel:${o.customer.phone}`}>
                {t("desk.call")} {o.customer.phone}
              </a>
            </p>
          )}
          <p className={`status ${o.status}`}>{t(statusText(o.kind, o.status))}</p>
          {o.feedback && (
            <p>
              {t("desk.told")} {t(`feedback.${o.feedback}`)}
            </p>
          )}
          <div className="actions">
            {NEXT_STATUS[o.kind][o.status].map((next, i) => (
              <button
                key={next}
                className={i === 0 && next !== "returned" ? "primary" : undefined}
                onClick={() => onMove(o.id, next)}
              >
                {t(statusText(o.kind, next))}
              </button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
