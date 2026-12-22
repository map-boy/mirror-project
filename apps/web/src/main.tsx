import "@fontsource-variable/bricolage-grotesque/index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { cameFromLook } from "./handoff/links";
import { isKiosk, watchIdle } from "./mirror/kiosk";
import { count, visitEvents } from "./shared/events";
import { deviceSession, memorySession } from "./shared/session";
import "./styles.css";

const kiosk = isKiosk(window.location.search);
const session = kiosk ? memorySession() : deviceSession(window.localStorage);
const root = createRoot(document.getElementById("root")!);

let visitor = 0;
const render = () =>
  root.render(
    <StrictMode>
      <App key={visitor} session={session} kiosk={kiosk} />
    </StrictMode>,
  );
render();

// A shop mirror sees many women, so it says nothing about new or returning ones.
if (!kiosk) visitEvents(session, cameFromLook(window.location.hash)).forEach(count);

if (kiosk) {
  document.documentElement.classList.add("kiosk");
  watchIdle(window, () => {
    session.clear();
    window.location.hash = "";
    visitor += 1; // a new key throws away all screen state, photos included
    render();
  });
}
