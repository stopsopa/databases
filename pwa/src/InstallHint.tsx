/**
 * "There is a button installing this app": a bubble under the address bar of the browser, pointing up at the
 * place where the browser shows its "Install" icon. The user asked for it on 2026-12-28: nothing on the page
 * said that the icon exists.
 *
 * What a page can and can't know about it:
 *   - WHERE the icon is: it can't. The icon belongs to the browser, a page sees nothing outside of its own
 *     viewport. The icon sits at the right end of the address bar, and what is on the right of the bar
 *     (extensions, the profile, the menu) differs from one user to another. So the arrow is aimed at the usual
 *     place (--install-hint-right of ./InstallHint.css) and the bubble shows a drawing of the icon to look for;
 *   - WHETHER the icon is there: it can. The browser fires "beforeinstallprompt" exactly when it offers
 *     installing: the page is installable and not installed yet. No event (already installed, Firefox, Safari)
 *     = no bubble. The event also lets a button of the page open the same dialog the icon opens: prompt();
 *   - is this the installed app: display-mode "standalone" (its own window). Never shown there.
 *
 * The bubble is the coach mark of the popover-react-coach-mark skill: popover="manual", placed by popover.css
 * against a "source", here an empty element fixed at the top of the page. "Got it" is remembered
 * (localStorage), the section "Install as an app" of the dashboard keeps its own button (useInstall() of
 * ./install.ts, where the event of the browser is caught).
 */
import { useEffect, useRef, useState } from "react";

import { useInstall } from "./install.ts";
import "./InstallHint.css";

const SEEN_KEY = "dbdiagram-install-hint-seen";

// the "Install" icon of the address bar of Chrome, drawn: what the user has to look for
export function InstallIcon() {
  return (
    <svg className="install-icon" viewBox="0 0 24 24" role="img" aria-label="the Install icon">
      <path
        d="M11 17H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h6M8 20h8M12 17v3M17 4v8m0 0-3-3m3 3 3-3M20 14v2a1 1 0 0 1-1 1h-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function InstallHint() {
  const install = useInstall();
  const anchor = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(() => localStorage.getItem(SEEN_KEY) === "1");
  const shown = !!install && !seen;

  useEffect(() => {
    const element = bubble.current as
      (HTMLDivElement & { showPopover(options?: { source?: HTMLElement }): void }) | null;
    if (!element || !shown) return;
    // source: the element popover.css places the bubble against
    element.showPopover({ source: anchor.current! });
    return () => element.hidePopover();
  }, [shown]);

  const dismiss = () => {
    localStorage.setItem(SEEN_KEY, "1");
    setSeen(true);
  };

  return (
    <>
      <span ref={anchor} className="install-hint-anchor" aria-hidden="true" />
      <div
        ref={bubble}
        id="install-hint"
        popover="manual"
        data-popover=""
        className="bottom-right install-hint"
        data-testid="install-hint"
      >
        <span className="install-hint-arrow" aria-hidden="true" />
        <p>
          <strong>This page can be installed as an app.</strong> Look for this icon <InstallIcon /> up there, at the
          right end of the address bar.
        </p>
        <div className="install-hint-buttons gcp-css gcp-small">
          <button
            type="button"
            data-testid="install-hint-install"
            onClick={() => {
              dismiss();
              install?.();
            }}
          >
            Install
          </button>
          <button type="button" className="secondary" data-testid="install-hint-dismiss" onClick={dismiss}>
            Got it
          </button>
        </div>
      </div>
    </>
  );
}
