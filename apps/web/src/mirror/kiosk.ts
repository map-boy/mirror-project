export const KIOSK_IDLE_SECONDS = 90;

export const isKiosk = (search: string) => new URLSearchParams(search).get("kiosk") === "1";

/** Calls onIdle after nobody touches the mirror for a while. Returns a stop function. */
export function watchIdle(
  target: EventTarget,
  onIdle: () => void,
  seconds = KIOSK_IDLE_SECONDS,
): () => void {
  let timer = setTimeout(onIdle, seconds * 1000);
  const wake = () => {
    clearTimeout(timer);
    timer = setTimeout(onIdle, seconds * 1000);
  };
  const events = ["pointerdown", "keydown"];
  events.forEach((e) => target.addEventListener(e, wake));
  return () => {
    clearTimeout(timer);
    events.forEach((e) => target.removeEventListener(e, wake));
  };
}
