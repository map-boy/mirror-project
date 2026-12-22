import type { OrderReceipt } from "@womirror/contracts";
import { useState, type FormEvent } from "react";
import { formatRwf, useText } from "../shared/i18n";
import { sendOrder } from "./api";

interface Props {
  productId: string;
  size: string;
  rulesVersion: string;
}

export function OrderForm({ productId, size, rulesVersion }: Props) {
  const t = useText();
  // One id per form, so pressing send again on a bad connection cannot order twice.
  const [id] = useState(() => crypto.randomUUID());
  const [state, setState] = useState<"ready" | "sending" | "failed" | OrderReceipt>("ready");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    setState("sending");
    try {
      setState(
        await sendOrder({
          id,
          productId,
          size,
          fit: { verdict: "FITS", rulesVersion },
          customer: { name: text("name"), phone: text("phone"), address: text("address") },
          payment: "cash_on_delivery",
        }),
      );
    } catch {
      setState("failed");
    }
  };

  if (typeof state === "object") {
    return (
      <div className="receipt" role="status">
        <h2>{t("order.done")}</h2>
        <p>{formatRwf(state.totalRwf)}</p>
        <p>{t("order.doneBody")}</p>
      </div>
    );
  }
  return (
    <form className="order" onSubmit={(e) => void submit(e)}>
      <h2>{t("order.title")}</h2>
      <label>
        {t("order.name")}
        <input name="name" required minLength={2} maxLength={80} autoComplete="name" />
      </label>
      <label>
        {t("order.phone")}
        <input name="phone" type="tel" required autoComplete="tel" />
      </label>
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
      <p>{t("order.pay")}</p>
      {state === "failed" && (
        <p className="error" role="alert">
          {t("order.error")}
        </p>
      )}
      <button className="primary" disabled={state === "sending"}>
        {t("order.send")}
      </button>
    </form>
  );
}
