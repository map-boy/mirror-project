import type { Product } from "@womirror/contracts";
import type { SizeAdvice } from "@womirror/fit-engine";
import { useCallback, useEffect, useRef, useState } from "react";
import { Verdict } from "../fit/Verdict";
import { overallVerdict } from "../fit/overall";
import { useText } from "../shared/i18n";
import {
  cameraProblem,
  MAX_VIDEO_SECONDS,
  openCamera,
  recordVideo,
  takePhoto,
  videoType,
  type CameraProblem,
  type Recording,
} from "./capture";

interface Props {
  product: Product | undefined;
  advice: SizeAdvice | undefined;
}

export function Mirror({ product, advice }: Props) {
  const t = useText();
  const video = useRef<HTMLVideoElement>(null);
  const recording = useRef<Recording | null>(null);
  const alive = useRef(true);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [problem, setProblem] = useState<CameraProblem | null>(null);
  const [useTimer, setUseTimer] = useState(true);
  const [countdown, setCountdown] = useState(0);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [look, setLook] = useState<{ file: File; url: string } | null>(null);
  const canRecord = videoType() !== undefined;

  const start = useCallback(async () => {
    setProblem(null);
    try {
      const opened = await openCamera();
      if (alive.current) setStream(opened);
      else opened.getTracks().forEach((track) => track.stop());
    } catch (error) {
      if (alive.current) setProblem(cameraProblem(error));
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      recording.current?.stop();
    };
  }, []);

  // Turn the camera light off as soon as the mirror closes.
  useEffect(() => {
    if (!stream) return;
    if (video.current) video.current.srcObject = stream;
    return () => stream.getTracks().forEach((track) => track.stop());
  }, [stream]);

  useEffect(() => () => void (look && URL.revokeObjectURL(look.url)), [look]);

  useEffect(() => {
    if (seconds === null) return;
    const id = setInterval(() => setSeconds((s) => (s === null ? null : s + 1)), 1000);
    return () => clearInterval(id);
  }, [seconds === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const caption =
    product && advice?.best ? `${product.name} · ${t("verdict.FITS")}` : (product?.name ?? "");

  const waitForPose = async () => {
    if (!useTimer) return;
    for (let left = 3; left > 0 && alive.current; left--) {
      setCountdown(left);
      await new Promise((r) => setTimeout(r, 1000));
    }
    setCountdown(0);
  };
  const show = (file: File) => {
    if (alive.current) setLook({ file, url: URL.createObjectURL(file) });
  };

  const photo = async () => {
    await waitForPose();
    if (!alive.current || !video.current) return;
    try {
      show(await takePhoto(video.current, caption));
    } catch {
      setProblem("busy");
    }
  };

  const film = async () => {
    if (recording.current) return recording.current.stop();
    await waitForPose();
    if (!alive.current || !video.current) return;
    try {
      recording.current = recordVideo(video.current, caption);
      setSeconds(0);
      show(await recording.current.done);
    } catch {
      setProblem("busy");
    } finally {
      recording.current = null;
      if (alive.current) setSeconds(null);
    }
  };

  const share = async () => {
    if (!look) return;
    try {
      await navigator.share({ files: [look.file] });
    } catch {
      // She closed the share sheet. Nothing to do.
    }
  };

  if (problem || !stream) {
    return (
      <section className="mirror-closed">
        <div className="glass">
          <h1>{t("welcome.title")}</h1>
          <p role={problem ? "alert" : undefined}>
            {t(problem ? `mirror.${problem}` : "mirror.intro")}
          </p>
          <button className="primary" onClick={() => void start()}>
            {t(problem ? "mirror.again" : "mirror.start")}
          </button>
        </div>
      </section>
    );
  }

  const canShare = look && navigator.canShare?.({ files: [look.file] });
  const waiting = countdown > 0;
  return (
    <section className="mirror-open">
      <h1 className="visually-hidden">{t("nav.mirror")}</h1>
      <video ref={video} className="reflection" autoPlay playsInline muted hidden={look !== null} />
      {look &&
        (look.file.type.startsWith("image/") ? (
          <img className="look" src={look.url} alt={t("mirror.look")} />
        ) : (
          <video
            className="look"
            src={look.url}
            controls
            loop
            autoPlay
            muted
            playsInline
            aria-label={t("mirror.look")}
          />
        ))}
      {product && !look && (
        <a className="checking" href={`#/shop/${product.id}`}>
          <span className="visually-hidden">{t("mirror.selected")}</span>
          <strong>{product.name}</strong>
          <Verdict verdict={overallVerdict(advice)} size={advice?.best} />
        </a>
      )}
      {waiting && (
        <p className="countdown" role="timer" aria-live="assertive">
          {countdown}
        </p>
      )}
      {seconds !== null && (
        <p className="recording" role="status">
          {Math.min(seconds, MAX_VIDEO_SECONDS)} / {MAX_VIDEO_SECONDS}
        </p>
      )}
      <div className="controls">
        {look ? (
          <>
            {canShare && (
              <button className="primary" onClick={() => void share()}>
                {t("mirror.share")}
              </button>
            )}
            <a className="button" href={look.url} download={look.file.name}>
              {t("mirror.save")}
            </a>
            <button onClick={() => setLook(null)}>{t("mirror.delete")}</button>
          </>
        ) : (
          <>
            <label className="timer">
              <input
                type="checkbox"
                checked={useTimer}
                disabled={waiting || seconds !== null}
                onChange={(e) => setUseTimer(e.target.checked)}
              />
              {t("mirror.timer")}
            </label>
            <button
              className="primary"
              disabled={waiting || seconds !== null}
              onClick={() => void photo()}
            >
              {t("mirror.photo")}
            </button>
            {canRecord ? (
              <button disabled={waiting} onClick={() => void film()}>
                {t(seconds === null ? "mirror.video" : "mirror.stop")}
              </button>
            ) : (
              <p className="note">{t("mirror.noVideo")}</p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
