import type { Body } from "@womirror/fit-engine";
import { useEffect, useRef, useState } from "react";
import { cameraProblem, openCamera, type CameraProblem } from "../mirror/capture";
import { useText } from "../shared/i18n";
import { loadPose, type PoseReader, type VisionPlace } from "./pose";
import { createScan, type ScanStep } from "./scan-session";

interface Props {
  heightCm: number;
  place: VisionPlace;
  onDone(cm: Body["cm"]): void;
  onCancel(): void;
}
type Status = "loading" | "failed" | CameraProblem | ScanStep;
const FRAME_GAP_MS = 120; // leaves a slow phone time to breathe

export function BodyScan({ heightCm, place, onDone, onCancel }: Props) {
  const t = useText();
  const video = useRef<HTMLVideoElement>(null);
  const finish = useRef(onDone);
  const [status, setStatus] = useState<Status>("loading");
  useEffect(() => {
    finish.current = onDone;
  }, [onDone]);

  useEffect(() => {
    let running = true;
    let stream: MediaStream | undefined;
    let pose: PoseReader | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const run = async () => {
      try {
        stream = await openCamera();
      } catch (error) {
        if (running) setStatus(cameraProblem(error));
        return;
      }
      if (!running || !video.current) return stream.getTracks().forEach((track) => track.stop());
      video.current.srcObject = stream;
      try {
        pose = await loadPose(place);
      } catch {
        if (running) setStatus("failed");
        return;
      }
      if (!running) return pose.close();

      const next = createScan(heightCm);
      const tick = async () => {
        if (!running) return;
        let wait = FRAME_GAP_MS;
        if (video.current && video.current.videoWidth > 0 && pose) {
          let step: ScanStep;
          try {
            const frame = await pose.read(video.current);
            if (!running) return;
            step = next(frame);
          } catch {
            if (running) setStatus("failed");
            return;
          }
          if (step.kind === "done") return finish.current(step.cm);
          setStatus(step);
          // Give her time to read the message or to turn.
          if (step.kind === "moved") wait = 2500;
          else if (step.view === "side" && step.progress === 0 && !step.issue) wait = 1500;
        }
        timer = setTimeout(() => void tick(), wait);
      };
      void tick();
    };
    void run();
    return () => {
      running = false;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
      pose?.close();
    };
  }, [heightCm, place]);

  const guide = typeof status === "object" && status.kind === "guide" ? status : null;
  const message =
    status === "loading"
      ? t("scan.loading")
      : status === "failed"
        ? t("scan.failed")
        : typeof status === "string"
          ? t(`mirror.${status}`)
          : guide
            ? guide.issue
              ? t(`issue.${guide.issue}`)
              : guide.progress > 0
                ? t("scan.hold")
                : t(`scan.${guide.view}`)
            : t("scan.moved");

  return (
    <section className="mirror-open">
      <h1 className="visually-hidden">{t("scan.start")}</h1>
      <video ref={video} className="reflection whole" autoPlay playsInline muted />
      <p className="guide" role="status">
        {message}
      </p>
      {guide && <progress max={1} value={guide.progress} aria-label={t("scan.hold")} />}
      <div className="controls">
        <button onClick={onCancel}>{t("scan.cancel")}</button>
      </div>
    </section>
  );
}
