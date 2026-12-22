import { useSyncExternalStore } from "react";

const subscribe = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};

/** "#/shop/wrap-dress" gives ["shop", "wrap-dress"]. A broken address gives [], the first screen. */
export function parseHash(hash: string): string[] {
  try {
    return hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return [];
  }
}

/** Tiny router. The phone's back button works. */
export const useHash = () => parseHash(useSyncExternalStore(subscribe, () => window.location.hash));
