import { HANDOFF_MINUTES } from "@womirror/contracts";
import { randomUUID } from "node:crypto";

/**
 * Looks on their way from a shop mirror to a phone. They arrive already encrypted, and the key
 * is only in the QR code, so we cannot open them. Memory only: never on disk, gone in minutes.
 */
export function createHandoffs(now: () => Date, maxTotalBytes = 256 * 1024 * 1024) {
  const waiting = new Map<string, { bytes: Uint8Array<ArrayBuffer>; expires: number }>();
  const clean = () => {
    for (const [id, item] of waiting) if (item.expires <= now().getTime()) waiting.delete(id);
  };
  const used = () => [...waiting.values()].reduce((sum, item) => sum + item.bytes.length, 0);

  return {
    /** Returns null when we are full. */
    put(bytes: Uint8Array<ArrayBuffer>): string | null {
      clean();
      if (used() + bytes.length > maxTotalBytes) return null;
      const id = randomUUID();
      waiting.set(id, { bytes, expires: now().getTime() + HANDOFF_MINUTES * 60_000 });
      return id;
    },
    get(id: string): Uint8Array<ArrayBuffer> | undefined {
      clean();
      return waiting.get(id)?.bytes;
    },
    /** Her phone calls this when the look has arrived. */
    drop: (id: string) => void waiting.delete(id),
    clean,
  };
}
export type Handoffs = ReturnType<typeof createHandoffs>;
