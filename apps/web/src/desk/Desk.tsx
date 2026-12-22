import type { DeskProduct, DeskState } from "@womirror/contracts";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useText } from "../shared/i18n";
import type { Session } from "../shared/session";
import { Refused } from "../shop/api";
import { deskApi, type DeskApi } from "./desk-api";
import { DeskClothes } from "./DeskClothes";
import { DeskOrders } from "./DeskOrders";
import { ProductForm } from "./ProductForm";

export default function Desk({ session }: { session: Session }) {
  const [key, setKey] = useState(() => session.get("shopKey") ?? "");
  const keep = (next: string) => {
    session.set("shopKey", next);
    setKey(next);
  };
  return key ? (
    <OpenDesk key={key} shopKey={key} onLeave={() => keep("")} />
  ) : (
    <Login onKey={keep} />
  );
}

function Login({ onKey }: { onKey(key: string): void }) {
  const t = useText();
  const [state, setState] = useState<"ready" | "asking" | "wrong" | "failed">("ready");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const key = String(new FormData(event.currentTarget).get("key") ?? "").trim();
    setState("asking");
    deskApi(key)
      .load()
      .then(
        () => onKey(key),
        (error: unknown) =>
          setState(error instanceof Refused && error.status === 401 ? "wrong" : "failed"),
      );
  };
  return (
    <section className="page">
      <h1>{t("desk.title")}</h1>
      <form className="order" onSubmit={submit}>
        <label>
          {t("desk.key")}
          <input name="key" type="password" required autoComplete="current-password" />
        </label>
        <p>{t("desk.keyHelp")}</p>
        {(state === "wrong" || state === "failed") && (
          <p className="error" role="alert">
            {t(state === "wrong" ? "desk.wrongKey" : "desk.failed")}
          </p>
        )}
        <button className="primary" disabled={state === "asking"}>
          {t("desk.enter")}
        </button>
      </form>
    </section>
  );
}

function OpenDesk({ shopKey, onLeave }: { shopKey: string; onLeave(): void }) {
  const t = useText();
  const api: DeskApi = useMemo(() => deskApi(shopKey), [shopKey]);
  const [state, setState] = useState<DeskState | null>(null);
  const [message, setMessage] = useState<"desk.failed" | "desk.changed" | "desk.saved" | null>(
    null,
  );
  const [part, setPart] = useState<"orders" | "clothes">("orders");
  const [editing, setEditing] = useState<DeskProduct | "new" | null>(null);

  const load = useCallback(
    () =>
      api.load().then(setState, (error: unknown) => {
        if (error instanceof Refused && error.status === 401) onLeave();
        else setMessage("desk.failed");
      }),
    [api, onLeave],
  );
  useEffect(() => {
    void load();
    // New orders appear by themselves while the desk is open.
    const id = setInterval(() => void load(), 60_000);
    return () => clearInterval(id);
  }, [load]);

  /** Does one thing, then shows the newest truth from the server. */
  const run = async (work: () => Promise<unknown>) => {
    setMessage(null);
    try {
      await work();
    } catch (error) {
      setMessage(error instanceof Refused && error.status === 409 ? "desk.changed" : "desk.failed");
    }
    await load();
  };

  if (editing) {
    return (
      <ProductForm
        api={api}
        product={editing === "new" ? null : editing}
        onClose={(saved) => {
          setEditing(null);
          setMessage(saved ? "desk.saved" : null);
          void load();
        }}
      />
    );
  }
  return (
    <section className="page wide">
      <div className="desk-head">
        <h1>{state?.shop.name ?? t("desk.title")}</h1>
        <button onClick={onLeave}>{t("desk.leave")}</button>
      </div>
      <div className="actions">
        {(["orders", "clothes"] as const).map((name) => (
          <button key={name} aria-pressed={part === name} onClick={() => setPart(name)}>
            {t(`desk.${name}`)}
          </button>
        ))}
        <button onClick={() => void run(async () => undefined)}>{t("desk.refresh")}</button>
      </div>
      {message && (
        <p
          className={message === "desk.saved" ? undefined : "error"}
          role={message === "desk.saved" ? "status" : "alert"}
        >
          {t(message)}
        </p>
      )}
      {!state ? (
        <p role="status">{t("shop.loading")}</p>
      ) : part === "orders" ? (
        <DeskOrders
          orders={state.orders}
          onMove={(id, status) => void run(() => api.move(id, status))}
        />
      ) : (
        <DeskClothes
          products={state.products}
          onAdd={() => setEditing("new")}
          onEdit={setEditing}
          onRemove={(p) => {
            if (window.confirm(t("desk.removeSure", { name: p.name })))
              void run(() => api.remove(p.id));
          }}
        />
      )}
    </section>
  );
}
