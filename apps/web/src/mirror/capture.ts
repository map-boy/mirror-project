/** Browser camera work. Everything stays on the device: nothing here talks to the network. */
export const MAX_VIDEO_SECONDS = 15;
const MAX_WIDTH = 720; // small files for low data

export type CameraProblem = "denied" | "missing" | "busy";

export function cameraProblem(error: unknown): CameraProblem {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "missing";
  return "busy";
}

export async function openCamera(): Promise<MediaStream> {
  if (!navigator.mediaDevices) throw new DOMException("No camera API", "NotFoundError");
  return navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 1280 } },
    audio: false,
  });
}

/** Draws one mirrored frame, as the woman sees herself, with our name in the corner. */
function draw(video: HTMLVideoElement, canvas: HTMLCanvasElement, caption: string): void {
  const scale = Math.min(1, MAX_WIDTH / video.videoWidth);
  const width = Math.round((video.videoWidth * scale) / 2) * 2;
  const height = Math.round((video.videoHeight * scale) / 2) * 2;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(-1, 0, 0, 1, width, 0);
  ctx.drawImage(video, 0, 0, width, height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const size = Math.round(width / 22);
  ctx.textBaseline = "bottom";
  ctx.shadowColor = "rgba(0,0,0,.7)";
  ctx.shadowBlur = size / 3;
  ctx.fillStyle = "#fff";
  ctx.font = `800 ${size}px "Bricolage Grotesque Variable", sans-serif`;
  ctx.fillText("WoMirror", size, height - size);
  if (caption) {
    ctx.font = `600 ${Math.round(size * 0.7)}px "Bricolage Grotesque Variable", sans-serif`;
    ctx.fillText(caption, size, height - size * 2.2);
  }
  ctx.shadowBlur = 0;
}

export function takePhoto(video: HTMLVideoElement, caption: string): Promise<File> {
  const canvas = document.createElement("canvas");
  draw(video, canvas, caption);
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
  stop(): void;
  done: Promise<File>;
}

export function recordVideo(video: HTMLVideoElement, caption: string): Recording {
  const type = videoType();
  if (!type) throw new Error("Video is not supported");
  const canvas = document.createElement("canvas");
  draw(video, canvas, caption);
  let frame = requestAnimationFrame(function next() {
    draw(video, canvas, caption);
    frame = requestAnimationFrame(next);
  });
  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 1_500_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => void chunks.push(e.data);
  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  const timer = setTimeout(stop, MAX_VIDEO_SECONDS * 1000);
  const done = new Promise<File>((resolve, reject) => {
    const cleanUp = () => {
      clearTimeout(timer);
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
  return { stop, done };
}
