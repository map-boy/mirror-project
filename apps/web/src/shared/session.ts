import { POINTS, SOURCE_ERROR_CM, type Body } from "@womirror/fit-engine";

/**
 * What the device remembers. On a phone it is localStorage. On a shared shop mirror
 * (?kiosk=1) it is memory only, so the next woman never sees the last one's data.
 */
export interface Session {
  get(key: string): string | null;
  set(key: string, value: string): void;
  clear(): void;
}

const PREFIX = "womirror.";

export function memorySession(): Session {
  const data = new Map<string, string>();
  return {
    get: (key) => data.get(key) ?? null,
    set: (key, value) => void data.set(key, value),
    clear: () => data.clear(),
  };
}

export function deviceSession(storage: Storage): Session {
  return {
    get: (key) => storage.getItem(PREFIX + key),
    set: (key, value) => storage.setItem(PREFIX + key, value),
    clear: () => {
      for (const key of Object.keys(storage)) if (key.startsWith(PREFIX)) storage.removeItem(key);
    },
  };
}

/** Reads saved measurements. Anything damaged is treated as "not measured". */
export function parseBody(text: string | null): Body | null {
  if (!text) return null;
  try {
    const raw = JSON.parse(text) as Partial<Body> | null;
    if (!raw || typeof raw.measuredOn !== "string" || typeof raw.cm !== "object" || !raw.cm)
      return null;
    const cm: Body["cm"] = {};
    for (const point of POINTS) {
      const value = raw.cm[point];
      if (typeof value === "number" && Number.isFinite(value)) cm[point] = value;
    }
    // An unknown source gets the largest error, so damaged data can only make the check stricter.
    const source = raw.source && raw.source in SOURCE_ERROR_CM ? raw.source : "camera";
    return { source, measuredOn: raw.measuredOn, cm };
  } catch {
    return null;
  }
}
