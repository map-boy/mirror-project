import { handoffReceipt } from "@womirror/contracts";
import { useState } from "react";
import { useText } from "../shared/i18n";
import { takeLink } from "./links";
import { lock } from "./lock";
import { QrCode } from "./QrCode";

async function send(look: File): Promise<string> {
  const { bytes, key } = await lock(look);
  const res = await fetch("/api/handoffs", { method: "POST", body: bytes });
  if (!res.ok) throw new Error(`Handoff failed: ${res.status}`);
  return takeLink(handoffReceipt.parse(await res.json()).id, key);
}

/** On a shop mirror this replaces Save and Share, which would leave her photo on the shop's computer. */
export function SendToPhone({ look }: { look: File }) {
  const t = useText();
  const [state, setState] = useState<"ready" | "locking" | "failed" | { link: string }>("ready");
  if (typeof state === "object") {
    return (
      <div className="qr-card" role="status">
        <p>
          <strong>{t("send.scan")}</strong>
        </p>
        <QrCode text={state.link} label={t("send.scan")} />
        <p>{t("send.promise")}</p>
      </div>
    );
  }
  return (
    <>
      <button
        className="primary"
        disabled={state === "locking"}
        onClick={() => {
          setState("locking");
          send(look).then(
            (link) => setState({ link }),
            () => setState("failed"),
          );
        }}
      >
        {t(state === "locking" ? "send.wait" : "send.button")}
      </button>
      {state === "failed" && (
        <p className="note" role="alert">
          {t("send.failed")}
        </p>
      )}
    </>
  );
}
