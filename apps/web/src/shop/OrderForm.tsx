import type { OrderKind, OrderView } from "@womirror/contracts";
import type { Verdict } from "@womirror/fit-engine";
import { useState, type FormEvent } from "react";
import { orderLink } from "../handoff/links";
import { QrCode } from "../handoff/QrCode";
import { formatRwf, useText } from "../shared/i18n";
import { Refused, sendOrder } from "./api";

interface Props {
  kind: OrderKind;
  productId: string;
  size: string;
  verdict: Verdict;
  rulesVersion: string;
  kiosk: boolean;
  onOrdered(id: string): void;
}
type State = "ready" | "sending" | OrderView | { failed: string };

export function OrderForm({
  kind,
  productId,
  size,
  verdict,
  rulesVersion,
  kiosk,
  onOrdered,
}: Props) {
  const t = useText();
  // One id per form, so pressing send again on a bad connection cannot order twice.
  const [id] = useState(() => crypto.randomUUID());
  const [state, setState] = useState<State>("ready");
  const visit = kind === "try_in_shop";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    const buyer = { name: text("name"), phone: text("phone") };
    setState("sending");
    try {
      const order = await sendOrder(
        visit
          ? {
              id,
              kind: "try_in_shop",
              productId,
              size,
              fit: { verdict: verdict === "FITS" ? "FITS" : "NOT_SURE", rulesVersion },
              customer: buyer,
            }
          : {
              id,
              kind: "delivery",
              productId,
              size,
              fit: { verdict: "FITS", rulesVersion },
              customer: { ...buyer, address: text("address") },
            },
      );
      onOrdered(order.id);
      setState(order);
    } catch (error) {
      setState({ failed: error instanceof Refused ? error.code : "" });
    }
  };

  if (typeof state === "object" && "id" in state) {
    return (
      <div className="receipt" role="status">
        <h2>{t("order.done")}</h2>
        <p>{formatRwf(state.totalRwf)}</p>
        <p>{t(state.isDemo ? "order.doneBody" : "order.real")}</p>
        {kiosk ? (
          <div className="qr-card">
            <strong>{t("order.follow")}</strong>
            <QrCode text={orderLink(state.id)} label={t("order.follow")} />
          </div>
        ) : (
          <a className="button" href="#/orders">
            {t("shop.orders")}
          </a>
        )}
      </div>
    );
  }
  const failed = typeof state === "object" ? state.failed : null;
  return (
    <form className="order" onSubmit={(e) => void submit(e)}>
      <h2>{t(visit ? "order.visitTitle" : "order.title")}</h2>
      <label>
        {t("order.name")}
        <input name="name" required minLength={2} maxLength={80} autoComplete="name" />
      </label>
      <label>
        {t("order.phone")}
        <input name="phone" type="tel" required autoComplete="tel" />
      </label>
      {!visit && (
        <label>
          {t("order.address")}
          <input
            name="address"
            required
            minLength={5}
            maxLength={200}
            autoComplete="street-address"
          />
        </label>
      )}
      <p>{t(visit ? "order.visitPay" : "order.pay")}</p>
      {failed !== null && (
        <p className="error" role="alert">
          {t(
            failed === "sold_out" || failed === "too_many_open"
              ? `order.${failed}`
              : failed === "paused"
                ? "shop.paused"
                : "order.error",
          )}
        </p>
      )}
      <button className="primary" disabled={state === "sending"}>
        {t("order.send")}
      </button>
    </form>
  );
}
