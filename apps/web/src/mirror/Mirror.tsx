import type { Product } from "@womirror/contracts";
import type { SizeAdvice } from "@womirror/fit-engine";
import { useCallback, useEffect, useRef, useState } from "react";
import { overallVerdict } from "../fit/overall";
import { Verdict } from "../fit/Verdict";
import { lookLink } from "../handoff/links";
import { SendToPhone } from "../handoff/SendToPhone";
import { count } from "../shared/events";
import { useText } from "../shared/i18n";
import {
  cameraProblem,
  hasTwoCameras,
  MAX_VIDEO_SECONDS,
  openCamera,
  recordVideo,
  takePhoto,
  videoType,
  type CameraProblem,
  type Facing,
  type Recording,
} from "./capture";
import { STILL_HERE } from "./kiosk";
import { LookActions } from "./LookActions";
import { LookView } from "./LookView";
import { StylePicker } from "./StylePicker";
import { TINT, type Style } from "./styles";

/** A shop mirror waits this long while she changes clothes. Then it wipes itself as usual. */
const CHANGING_ROOM_MINUTES = 5;

interface Props {
  product: Product | undefined;
  shopName: string | undefined;
  advice: SizeAdvice | undefined;
  /** A shared shop mirror. It keeps nothing. */
  kiosk: boolean;
  /** True when she opened the mirror before, so it opens at once. */
  openNow: boolean;
  onOpened(): void;
}

export function Mirror({ product, shopName, advice, kiosk, openNow, onOpened }: Props) {
  const t = useText();
  const video = useRef<HTMLVideoElement>(null);
  const recording = useRef<Recording | null>(null);
  const open = useRef<MediaStream | null>(null);
  const alive = useRef(true);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [opening, setOpening] = useState(openNow);
  const [problem, setProblem] = useState<CameraProblem | null>(null);
  const [facing, setFacing] = useState<Facing>("user");
  const [canTurn, setCanTurn] = useState(false);
  const [style, setStyle] = useState<Style>("clear");
  const [useTimer, setUseTimer] = useState(true);
  const [countdown, setCountdown] = useState(0);
  const [film, setFilm] = useState<"off" | "on" | "paused">("off");
  const [seconds, setSeconds] = useState(0);
  const [look, setLook] = useState<{ file: File; url: string } | null>(null);
  const canRecord = videoType() !== undefined;

  const start = useCallback(
    async (side: Facing) => {
      setProblem(null);
      // Most phones cannot open the second camera while the first one is on.
      open.current?.getTracks().forEach((track) => track.stop());
      try {
        const opened = await openCamera(side);
        if (!alive.current) return opened.getTracks().forEach((track) => track.stop());
        open.current = opened;
        setFacing(side);
        setStream(opened);
        onOpened();
        if (!kiosk) setCanTurn(await hasTwoCameras());
      } catch (error) {
        if (alive.current) setProblem(cameraProblem(error));
      } finally {
        if (alive.current) setOpening(false);
      }
    },
    [kiosk, onOpened],
  );

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      recording.current?.stop();
    };
  }, []);

  // Like a real mirror, it is simply there when she comes back.
  const first = useRef(openNow);
  useEffect(() => {
    if (!first.current) return;
    first.current = false;
    // The effect itself changes nothing on screen: the camera answers later.
    void Promise.resolve().then(() => start("user"));
  }, [start]);

  // Turn the camera light off as soon as the mirror closes.
  useEffect(() => {
    if (!stream) return;
    if (video.current) video.current.srcObject = stream;
    return () => stream.getTracks().forEach((track) => track.stop());
  }, [stream]);

  useEffect(() => () => void (look && URL.revokeObjectURL(look.url)), [look]);

  useEffect(() => {
    if (film !== "on") return;
    const id = setInterval(() => setSeconds(Math.floor(recording.current?.seconds() ?? 0)), 200);
    return () => clearInterval(id);
  }, [film]);

  useEffect(() => {
    if (film !== "paused") return;
    let left = CHANGING_ROOM_MINUTES * 2;
    const id = setInterval(() => {
      if (left-- > 0) window.dispatchEvent(new Event(STILL_HERE));
    }, 30_000);
    return () => clearInterval(id);
  }, [film]);

  const caption =
    product && advice?.best ? `${product.name} · ${t("verdict.FITS")}` : (product?.name ?? "");
  const options = { caption, style, facing };

  const waitForPose = async (always = false) => {
    if (!useTimer && !always) return;
    for (let left = 3; left > 0 && alive.current; left--) {
      setCountdown(left);
      await new Promise((r) => setTimeout(r, 1000));
    }
    if (alive.current) setCountdown(0);
  };
  const show = (file: File) => {
    if (!alive.current) return;
    setLook({ file, url: URL.createObjectURL(file) });
    count("look_made");
  };

  const photo = async () => {
    await waitForPose();
    if (!alive.current || !video.current) return;
    try {
      show(await takePhoto(video.current, options));
    } catch {
      setProblem("busy");
    }
  };

  const record = async () => {
    await waitForPose();
    if (!alive.current || !video.current) return;
    try {
      const now = recordVideo(video.current, options);
      recording.current = now;
      setSeconds(0);
      setFilm("on");
      show(await now.done);
    } catch {
      if (alive.current) setProblem("busy");
    } finally {
      recording.current = null;
      if (alive.current) setFilm("off");
    }
  };

  const goOn = async () => {
    setFilm("on"); // shows the mirror again, so she can find her place
    await waitForPose(true);
    recording.current?.resume();
  };

  if (problem || !stream) {
    return (
      <section className="mirror-closed">
        <div className="glass">
          <h1>{t("welcome.title")}</h1>
          <p role={problem ? "alert" : undefined}>
            {t(problem ? `mirror.${problem}` : "mirror.intro")}
          </p>
          <button className="primary" disabled={opening} onClick={() => void start("user")}>
            {t(problem ? "mirror.again" : "mirror.start")}
          </button>
        </div>
      </section>
    );
  }

  const waiting = countdown > 0;
  const tint = TINT[style];
  const shareText =
    product && shopName
      ? t("share.item", { name: product.name, shop: shopName, link: lookLink(product.id) })
      : t("share.plain", { link: lookLink() });

  return (
    <section className="mirror-open">
      <h1 className="visually-hidden">{t("nav.mirror")}</h1>
      <div className="stage" hidden={look !== null || film === "paused"}>
        <video
          ref={video}
          className={`reflection ${facing}`}
          autoPlay
          playsInline
          muted
          aria-label={t("nav.mirror")}
        />
        {tint && (
          <div className="tint" style={{ background: tint.color, mixBlendMode: tint.blend }} />
        )}
        {style === "imigongo" && <div className="imigongo" />}
      </div>
      {look && <LookView look={look} />}
      {film === "paused" && (
        <div className="changing">
          <h2>{t("mirror.paused")}</h2>
          <p>{t("mirror.pausedBody")}</p>
        </div>
      )}
      {product && !look && film === "off" && (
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
      {film !== "off" && (
        <p className="recording" role="status">
          {Math.min(seconds, MAX_VIDEO_SECONDS)} / {MAX_VIDEO_SECONDS}
        </p>
      )}
      <div className="controls">
        {look ? (
          <>
            {kiosk ? (
              <SendToPhone key={look.url} look={look.file} />
            ) : (
              <LookActions look={look} text={shareText} />
            )}
            <button onClick={() => setLook(null)}>{t("mirror.delete")}</button>
          </>
        ) : film === "off" ? (
          <>
            <StylePicker value={style} disabled={waiting} onChange={setStyle} />
            <label className="timer">
              <input
                type="checkbox"
                checked={useTimer}
                disabled={waiting}
                onChange={(e) => setUseTimer(e.target.checked)}
              />
              {t("mirror.timer")}
            </label>
            {canTurn && (
              <button
                disabled={waiting}
                onClick={() => void start(facing === "user" ? "environment" : "user")}
              >
                {t("mirror.turn")}
              </button>
            )}
            <button className="primary" disabled={waiting} onClick={() => void photo()}>
              {t("mirror.photo")}
            </button>
            {canRecord ? (
              <button disabled={waiting} onClick={() => void record()}>
                {t("mirror.video")}
              </button>
            ) : (
              <p className="note">{t("mirror.noVideo")}</p>
            )}
          </>
        ) : (
          <>
            {film === "paused" ? (
              <button className="primary" onClick={() => void goOn()}>
                {t("mirror.resume")}
              </button>
            ) : (
              <button
                className="primary"
                disabled={waiting}
                onClick={() => {
                  recording.current?.pause();
                  setFilm("paused");
                }}
              >
                {t("mirror.pause")}
              </button>
            )}
            <button disabled={waiting} onClick={() => recording.current?.stop()}>
              {t("mirror.stop")}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
