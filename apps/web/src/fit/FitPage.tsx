import { POINTS, type Body } from "@womirror/fit-engine";
import { useEffect, useState } from "react";
import { sizeLink } from "../handoff/links";
import { QrCode } from "../handoff/QrCode";
import { BodyScan } from "../scan/BodyScan";
import { DOWNLOAD_MB, findVision, type VisionPlace } from "../scan/pose";
import { count } from "../shared/events";
import { useText } from "../shared/i18n";
import { FitForm } from "./FitForm";
import { today } from "./today";

const HEIGHT_CM = [130, 210] as const;

interface Props {
  kiosk: boolean;
  body: Body | null;
  height: string;
  onHeight(height: string): void;
  onSave(body: Body): void;
  onClear(): void;
}

/** The camera measures. The only number she types is her height, which gives the scale. */
export function FitPage({ kiosk, body, height, onHeight, onSave, onClear }: Props) {
  const t = useText();
  const [scanning, setScanning] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [place, setPlace] = useState<VisionPlace | null>(null);
  const sends = place === "server" || place === "abroad";
  const [agreed, setAgreed] = useState(false);
  const [sending, setSending] = useState(false);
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
          count("scan_done");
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
          if (ok) count("scan_started");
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
          {body.source === "camera" && <p className="notice">{t("fit.cameraLimit")}</p>}
          <p role="status">{t("fit.saved")}</p>
          <div className="actions">
            <a className="button" href="#/shop">
              {t("shop.title")}
            </a>
            <button onClick={onClear}>{t("fit.clear")}</button>
            {kiosk && !sending && (
              <button onClick={() => setSending(true)}>{t("size.send")}</button>
            )}
          </div>
          {kiosk && sending && (
            <div className="qr-card" role="status">
              <strong>{t("send.scan")}</strong>
              <QrCode text={sizeLink(body)} label={t("send.scan")} />
              <p>{t("size.promise")}</p>
            </div>
          )}
        </>
      )}
      <details>
        <summary>{t("fit.byHand")}</summary>
        {/* A new scan replaces what is in the boxes. */}
        <FitForm key={JSON.stringify(body)} body={body} kiosk={kiosk} onSave={onSave} />
      </details>
    </section>
  );
}
