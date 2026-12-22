import type { Body } from "@womirror/fit-engine";
import { parseBody } from "../shared/session";
import { fromBase64Url, toBase64Url } from "./lock";

const page = (path: string) => `${window.location.origin}/#/${path}`;

/** Opens the garment with HER fit. "look" tells us that a shared look brought her. */
export const lookLink = (productId?: string) =>
  page(productId ? `shop/${productId}/look` : "mirror/look");
export const cameFromLook = (hash: string) => hash.endsWith("/look");

export const takeLink = (id: string, key: string) => page(`take/${id}/${key}`);
export const orderLink = (id: string) => page(`orders/${id}`);

/** Her measurements travel inside the QR code itself. No server sees them. */
export const sizeLink = (body: Body) =>
  page(`size/${toBase64Url(new TextEncoder().encode(JSON.stringify(body)))}`);

export function readSize(text: string | undefined): Body | null {
  try {
    return text ? parseBody(new TextDecoder().decode(fromBase64Url(text))) : null;
  } catch {
    return null;
  }
}
