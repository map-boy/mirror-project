import type { Frame } from "@womirror/body-vision";
import { cocoToPose, type CocoJoint } from "./coco";

/** Compressed download of the on-device engine plus model, rounded up. */
export const DOWNLOAD_MB = 10;

/**
 * "server": YOLO in our Python service. Pictures are sent, used in memory and forgotten.
 * "abroad": the same service on a host outside Rwanda (Hugging Face). The consent text says so.
 * "device": MediaPipe in the browser. Nothing is sent. Used when the server cannot be reached.
 */
export type VisionPlace = "server" | "abroad" | "device";

export interface PoseReader {
  read(video: HTMLVideoElement): Promise<Frame | null>;
  close(): void;
}

export async function findVision(): Promise<VisionPlace> {
  try {
    const res = await fetch("/vision-api/health", {
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    const body: unknown = await res.json();
    if (!res.ok || typeof body !== "object" || body === null || !("ok" in body)) return "device";
    return "abroad" in body && body.abroad === true ? "abroad" : "server";
  } catch {
    return "device";
  }
}

export const loadPose = (place: VisionPlace) => (place === "device" ? devicePose() : serverPose());

const MAX_SIDE = 640;

async function serverPose(): Promise<PoseReader> {
  const canvas = document.createElement("canvas");
  const maskCanvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const maskCtx = maskCanvas.getContext("2d", { willReadFrequently: true });
  const abort = new AbortController();
  if (!ctx || !maskCtx) throw new Error("No canvas");
  return {
    async read(video) {
      const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const picture = await new Promise<Blob | null>((done) =>
        canvas.toBlob(done, "image/jpeg", 0.8),
      );
      if (!picture) throw new Error("No picture");
      const res = await fetch("/vision-api/read", {
        method: "POST",
        headers: { "content-type": "image/jpeg" },
        body: picture,
        signal: AbortSignal.any([abort.signal, AbortSignal.timeout(15_000)]),
      });
      if (!res.ok) throw new Error(`Vision failed: ${res.status}`);
      const { person } = (await res.json()) as {
        person: { joints: CocoJoint[]; mask: string } | null;
      };
      if (!person) return null;
      const bytes = Uint8Array.from(atob(person.mask), (c) => c.charCodeAt(0));
      const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
      const { width, height } = image;
      maskCanvas.width = width;
      maskCanvas.height = height;
      maskCtx.drawImage(image, 0, 0);
      image.close();
      const rgba = maskCtx.getImageData(0, 0, width, height).data;
      const mask = new Float32Array(width * height);
      for (let i = 0; i < mask.length; i++) mask[i] = (rgba[i * 4] ?? 0) / 255;
      return { mask, width, height, landmarks: cocoToPose(person.joints) };
    },
    close: () => abort.abort(),
  };
}

async function devicePose(): Promise<PoseReader> {
  const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
  const engine = await FilesetResolver.forVisionTasks("/vision/wasm");
  const model = await PoseLandmarker.createFromOptions(engine, {
    baseOptions: { modelAssetPath: "/vision/pose_landmarker_lite.task", delegate: "CPU" },
    runningMode: "VIDEO",
    numPoses: 1,
    outputSegmentationMasks: true,
  });
  return {
    async read(video) {
      const result = model.detectForVideo(video, performance.now());
      const landmarks = result.landmarks[0];
      const mask = result.segmentationMasks?.[0];
      const frame =
        landmarks && mask
          ? {
              landmarks,
              mask: mask.getAsFloat32Array().slice(),
              width: mask.width,
              height: mask.height,
            }
          : null;
      result.close();
      return frame;
    },
    close: () => model.close(),
  };
}
