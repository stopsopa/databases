/**
 * Does the browser offer to install the app, and the function installing it: useInstall().
 *
 * The browser (Chrome, Edge) fires "beforeinstallprompt" when the page is installable and not installed yet:
 * the moment its "Install" icon shows in the address bar. The event comes once, possibly before anything is
 * rendered, so it is caught here, at the load of the module, and kept. Its prompt() opens the dialog the icon
 * opens. Used by ./InstallHint.tsx (the bubble pointing at the icon, the whole reasoning is in its top
 * comment) and by the section "Install as an app" of ./Dashboard.tsx.
 */
import { useSyncExternalStore } from "react";

// not in the types of TypeScript: Chrome and Edge only
type InstallEvent = Event & { prompt: () => Promise<unknown> };

// the event the browser gave: kept, because it comes once, possibly before anything is rendered
let offered: InstallEvent | null = null;
const listeners = new Set<() => void>();

const set = (event: InstallEvent | null) => {
  offered = event;
  for (const listener of listeners) listener();
};

window.addEventListener("beforeinstallprompt", (event) => set(event as InstallEvent));
window.addEventListener("appinstalled", () => set(null));

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

// the installed app: a window of its own, no address bar and nothing to install
const standalone = () =>
  ["standalone", "window-controls-overlay", "minimal-ui"].some((mode) => matchMedia(`(display-mode: ${mode})`).matches);

/**
 * undefined: the browser doesn't offer installing now (installed, not supported, or this is the installed
 * app). Otherwise a function opening the dialog of the browser. It has to be called from a click.
 */
export function useInstall(): (() => void) | undefined {
  const event = useSyncExternalStore(subscribe, () => offered);
  if (!event || standalone()) return undefined;
  return () => {
    // a prompt can be used once: the browser fires the event again when the user refused
    set(null);
    event.prompt?.().catch(() => undefined);
  };
}
