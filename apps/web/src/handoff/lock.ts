/**
 * Locks a look with a new key each time. The server gets only the locked bytes. The key travels in
 * the QR code, behind the "#", which browsers never send to a server.
 */
const TYPES = ["image/jpeg", "video/mp4", "video/webm"] as const;
const IV_BYTES = 12;

export const toBase64Url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

export const fromBase64Url = (text: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));

export async function lock(file: Blob): Promise<{ bytes: Uint8Array<ArrayBuffer>; key: string }> {
  const type = TYPES.indexOf(file.type as (typeof TYPES)[number]);
  if (type < 0) throw new Error(`Cannot send ${file.type}`);
  const content = new Uint8Array(await file.arrayBuffer());
  const plain = new Uint8Array(content.length + 1);
  plain[0] = type;
  plain.set(content, 1);

  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const locked = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
  const bytes = new Uint8Array(IV_BYTES + locked.length);
  bytes.set(iv);
  bytes.set(locked, IV_BYTES);
  return { bytes, key: toBase64Url(new Uint8Array(await crypto.subtle.exportKey("raw", key))) };
}

/** Throws if the key is wrong or if anybody changed even one bit. */
export async function unlock(bytes: Uint8Array<ArrayBuffer>, keyText: string): Promise<File> {
  const key = await crypto.subtle.importKey("raw", fromBase64Url(keyText), "AES-GCM", false, [
    "decrypt",
  ]);
  const iv = bytes.slice(0, IV_BYTES);
  const plain = new Uint8Array(
    await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, bytes.slice(IV_BYTES)),
  );
  const type = TYPES[plain[0] ?? -1];
  if (!type) throw new Error("Unknown kind of look");
  const ext = type === "image/jpeg" ? "jpg" : type.slice("video/".length);
  return new File([plain.slice(1)], `womirror-${Date.now()}.${ext}`, { type });
}
