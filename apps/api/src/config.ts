import { join } from "node:path";

/** Every setting in one place. All of them have a safe default, and none turns demo mode on. */
export function readConfig(env: Record<string, string | undefined>) {
  const demo = env["DEMO"] === "1";
  return {
    port: Number(env["PORT"] || 8787),
    // Demo shops have public keys, so they live in their own file and can never reach real shops.
    dbFile: env["DB_FILE"] || join("data", demo ? "demo.db" : "womirror.db"),
    /** Folder with the built web app. Empty in development, where Vite serves it. */
    webDir: env["WEB_DIR"] || undefined,
    webOrigin: env["WEB_ORIGIN"] || undefined,
    demo,
    /** Set to 1 only behind a proxy that writes X-Forwarded-For itself. Otherwise anyone can fake it. */
    trustProxy: env["TRUST_PROXY"] === "1",
    vision: env["VISION_URL"]
      ? { url: env["VISION_URL"], token: env["VISION_TOKEN"] || undefined }
      : undefined,
  };
}
