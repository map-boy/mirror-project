import { POINTS, type Body } from "@womirror/fit-engine";
import { useText } from "../shared/i18n";
import { readSize } from "./links";

/** Opens the measurements that a shop took with its tape. She decides if her phone keeps them. */
export function SizePage({ code, onSave }: { code: string; onSave(body: Body): void }) {
  const t = useText();
  const body = readSize(code);
  return (
    <section className="page">
      <h1>{t("size.title")}</h1>
      {body ? (
        <>
          <dl>
            {POINTS.filter((p) => body.cm[p] !== undefined).map((p) => (
              <div key={p}>
                <dt>{t(`fit.${p}`)}</dt>
                <dd>{body.cm[p]} cm</dd>
              </div>
            ))}
          </dl>
          <button
            className="primary"
            onClick={() => {
              onSave(body);
              // Also removes her measurements from the address bar and the history.
              window.location.replace("#/fit");
            }}
          >
            {t("size.save")}
          </button>
        </>
      ) : (
        <p role="alert">{t("size.broken")}</p>
      )}
    </section>
  );
}
