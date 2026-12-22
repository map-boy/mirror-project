import { useEffect, useState } from "react";
import { LookActions } from "../mirror/LookActions";
import { LookView } from "../mirror/LookView";
import { useText } from "../shared/i18n";
import { unlock } from "./lock";

/** Kept outside the screen: React may mount a screen twice, but the look can be taken only once. */
const taken = new Map<string, Promise<File>>();

function take(id: string, key: string): Promise<File> {
  const known = taken.get(id);
  if (known) return known;
  const work = (async () => {
    const path = `/api/handoffs/${encodeURIComponent(id)}`;
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) throw new Error(`Take failed: ${res.status}`);
    const file = await unlock(new Uint8Array(await res.arrayBuffer()), key);
    // It is safe here now, so the server can forget it. If this fails, it forgets by itself.
    void fetch(path, { method: "DELETE" }).catch(() => undefined);
    return file;
  })();
  taken.set(id, work);
  work.catch(() => taken.delete(id)); // a bad connection may be tried again
  return work;
}

export function TakePage({ id, code }: { id: string; code: string }) {
  const t = useText();
  const [look, setLook] = useState<{ file: File; url: string } | "loading" | "gone">("loading");
  useEffect(() => {
    let here = true;
    let url: string | undefined;
    take(id, code).then(
      (file) => {
        if (!here) return;
        url = URL.createObjectURL(file);
        setLook({ file, url });
      },
      () => here && setLook("gone"),
    );
    return () => {
      here = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, code]);

  return (
    <section className="page">
      <h1>{t("take.title")}</h1>
      {look === "loading" && <p role="status">{t("take.loading")}</p>}
      {look === "gone" && <p role="alert">{t("take.gone")}</p>}
      {typeof look === "object" && (
        <>
          <div className="taken">
            <LookView look={look} />
          </div>
          <p>{t("take.keep")}</p>
          <div className="actions">
            <LookActions look={look} text={t("share.plain", { link: window.location.origin })} />
          </div>
        </>
      )}
    </section>
  );
}
