import { POINTS, type Body } from "@womirror/fit-engine";
import { useEffect, useState } from "react";
import { BodyScan } from "../scan/BodyScan";
import { DOWNLOAD_MB, findVision, type VisionPlace } from "../scan/pose";
import { useText } from "../shared/i18n";
import { FitForm } from "./FitForm";
import { today } from "./today";

const HEIGHT_CM = [130, 210] as const;

interface Props {
  body: Body | null;
  height: string;
  onHeight(height: string): void;
  onSave(body: Body): void;
  onClear(): void;
}

/** The camera measures. The only number she types is her height, which gives the scale. */
export function FitPage({ body, height, onHeight, onSave, onClear }: Props) {
  const t = useText();
  const [scanning, setScanning] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [place, setPlace] = useState<VisionPlace | null>(null);
  const sends = place === "server" || place === "abroad";
  const [agreed, setAgreed] = useState(false);
  useEffect(() => {
    let here = true;
    void findVision().then((found) => here && setPlace(found));
    return () => {
      here = false;
    };
  }, []);
  const cm = Number(height.replace(",", "."));

  if (scanning && place) {
    return (
      <BodyScan
        heightCm={cm}
        place={place}
        onCancel={() => setScanning(false)}
        onDone={(measured) => {
          setScanning(false);
          onSave({ source: "camera", measuredOn: today(), cm: measured });
        }}
      />
    );
  }
  return (
    <section className="page">
      <h1>{t("fit.title")}</h1>
      <p>{t("fit.intro")}</p>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const ok = cm >= HEIGHT_CM[0] && cm <= HEIGHT_CM[1];
          setWrong(!ok);
          setScanning(ok);
        }}
      >
        <div className="measure">
          <label htmlFor="height">{t("fit.height")}</label>
          <span className="cm">
            <input
              id="height"
              inputMode="decimal"
              autoComplete="off"
              value={height}
              aria-invalid={wrong}
              aria-describedby={wrong ? "height-error" : undefined}
              onChange={(e) => onHeight(e.target.value)}
            />
            cm
          </span>
          {wrong && (
            <p className="error" id="height-error">
              {t("fit.range", { low: HEIGHT_CM[0], high: HEIGHT_CM[1] })}
            </p>
          )}
        </div>
        {sends && (
          <label className="filter">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            {t(place === "abroad" ? "scan.consentAbroad" : "scan.consent")}
          </label>
        )}
        <button className="primary" disabled={!place || (sends && !agreed)}>
          {t(body ? "scan.again" : "scan.start")}
        </button>
        {place === "device" && <p className="quiet">{t("scan.download", { mb: DOWNLOAD_MB })}</p>}
      </form>
      {body && (
        <>
          <h2>{t("fit.result")}</h2>
          <dl>
            {POINTS.map((p) => (
              <div key={p}>
                <dt>{t(`fit.${p}`)}</dt>
                <dd>{body.cm[p] === undefined ? "?" : `${body.cm[p]} cm`}</dd>
              </div>
            ))}
          </dl>
          <p role="status">{t("fit.saved")}</p>
          <div className="actions">
            <a className="button" href="#/shop">
              {t("shop.title")}
            </a>
            <button onClick={onClear}>{t("fit.clear")}</button>
          </div>
        </>
      )}
      <details>
        <summary>{t("fit.byHand")}</summary>
        {/* A new scan replaces what is in the boxes. */}
        <FitForm key={JSON.stringify(body)} body={body} onSave={onSave} />
      </details>
    </section>
  );
}
