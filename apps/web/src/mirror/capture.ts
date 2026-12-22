import { paintStyle, type Style } from "./styles";

/** Browser camera work. Everything stays on the device: nothing here talks to the network. */
export const MAX_VIDEO_SECONDS = 15;
const MAX_WIDTH = 720; // small files for low data

export type CameraProblem = "denied" | "missing" | "busy";
/** "user" is the selfie camera. "environment" is the back camera, for a photo in a real mirror. */
export type Facing = "user" | "environment";

export interface LookOptions {
  caption: string;
  style: Style;
  facing: Facing;
}

export function cameraProblem(error: unknown): CameraProblem {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "missing";
  return "busy";
}

export async function openCamera(facing: Facing = "user"): Promise<MediaStream> {
  if (!navigator.mediaDevices) throw new DOMException("No camera API", "NotFoundError");
  return navigator.mediaDevices.getUserMedia({
    video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1280 } },
    audio: false,
  });
}

/** Works only after the camera was allowed once. Before that, browsers hide the list. */
export async function hasTwoCameras(): Promise<boolean> {
  const all = (await navigator.mediaDevices?.enumerateDevices()) ?? [];
  return all.filter((d) => d.kind === "videoinput").length > 1;
}

/** Draws one frame as she sees it, with the style and our name in the corner. */
function draw(video: HTMLVideoElement, canvas: HTMLCanvasElement, look: LookOptions): void {
  const scale = Math.min(1, MAX_WIDTH / video.videoWidth);
  const width = Math.round((video.videoWidth * scale) / 2) * 2;
  const height = Math.round((video.videoHeight * scale) / 2) * 2;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  if (look.facing === "user") ctx.setTransform(-1, 0, 0, 1, width, 0);
  ctx.drawImage(video, 0, 0, width, height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  paintStyle(ctx, width, height, look.style);
  const size = Math.round(width / 22);
  const bottom = height - size - (look.style === "imigongo" ? width * 0.075 : 0);
  ctx.textBaseline = "bottom";
  ctx.shadowColor = "rgba(0,0,0,.7)";
  ctx.shadowBlur = size / 3;
  ctx.fillStyle = "#fff";
  ctx.font = `800 ${size}px "Bricolage Grotesque Variable", sans-serif`;
  ctx.fillText("WoMirror", size, bottom);
  if (look.caption) {
    ctx.font = `600 ${Math.round(size * 0.7)}px "Bricolage Grotesque Variable", sans-serif`;
    ctx.fillText(look.caption, size, bottom - size * 1.2);
  }
  ctx.shadowBlur = 0;
}

export function takePhoto(video: HTMLVideoElement, look: LookOptions): Promise<File> {
  const canvas = document.createElement("canvas");
  draw(video, canvas, look);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(new File([blob], `womirror-${Date.now()}.jpg`, { type: "image/jpeg" }))
          : reject(new Error("Photo failed")),
      "image/jpeg",
      0.88,
    ),
  );
}

export function videoType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return ["video/mp4", "video/webm;codecs=vp9", "video/webm"].find((t) =>
    MediaRecorder.isTypeSupported(t),
  );
}

export interface Recording {
  /** Nothing is drawn or recorded while paused. She may be changing clothes. */
  pause(): void;
  resume(): void;
  stop(): void;
  /** Seconds recorded so far. Pauses do not count. */
  seconds(): number;
  done: Promise<File>;
}

const FLASH_MS = 260;

export function recordVideo(video: HTMLVideoElement, look: LookOptions): Recording {
  const type = videoType();
  if (!type) throw new Error("Video is not supported");
  const canvas = document.createElement("canvas");
  let recordedMs = 0; // before the part that is running now
  let partStart: number | null = performance.now();
  let flashFrom = -Infinity;
  const elapsedMs = () => recordedMs + (partStart === null ? 0 : performance.now() - partStart);

  draw(video, canvas, look);
  let frame = 0;
  const loop = () => {
    draw(video, canvas, look);
    // A short white flash hides the cut between two outfits.
    const light = 1 - (performance.now() - flashFrom) / FLASH_MS;
    const ctx = light > 0 ? canvas.getContext("2d") : null;
    if (ctx) {
      ctx.fillStyle = `rgb(255 255 255 / ${light})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    if (elapsedMs() >= MAX_VIDEO_SECONDS * 1000) return stop();
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 1_500_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => void chunks.push(e.data);
  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  // Browsers stop drawing in a hidden tab, so a timer also watches the limit.
  const guard = setInterval(() => {
    if (elapsedMs() >= MAX_VIDEO_SECONDS * 1000) stop();
  }, 250);
  const done = new Promise<File>((resolve, reject) => {
    const cleanUp = () => {
      clearInterval(guard);
      cancelAnimationFrame(frame);
      stream.getTracks().forEach((t) => t.stop());
    };
    recorder.onerror = () => {
      cleanUp();
      reject(new Error("Recording failed"));
    };
    recorder.onstop = () => {
      cleanUp();
      const base = type.split(";")[0] ?? type;
      const ext = base === "video/mp4" ? "mp4" : "webm";
      resolve(new File(chunks, `womirror-${Date.now()}.${ext}`, { type: base }));
    };
  });
  recorder.start(1000);
  return {
    pause() {
      if (recorder.state !== "recording") return;
      recorder.pause();
      cancelAnimationFrame(frame);
      recordedMs = elapsedMs();
      partStart = null;
    },
    resume() {
      if (recorder.state !== "paused") return;
      flashFrom = performance.now();
      partStart = performance.now();
      recorder.resume();
      frame = requestAnimationFrame(loop);
    },
    stop,
    seconds: () => elapsedMs() / 1000,
    done,
  };
}
