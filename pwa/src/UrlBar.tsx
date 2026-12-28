/**
 * The address bar of the app: at the top of the window, an input on the whole width with back / forward on its
 * left and reload / copy glued to its right edge. It shows where the window is as a link of the protocol of
 * the app (web+dbdiagram://..., ./address.ts says why a link and not the real address), follows every
 * navigation, and takes a typed or pasted address and goes there on Enter.
 *
 * Why: the installed app is a window with no address bar of a browser, so there was no way to see where it is,
 * to copy a link to the open project, to paste one, or to go back. The user asked for it on 2026-12-28, as
 * a port of the bar of AgentsMD Studio (URL_BAR.md of that project). What is different here: that one asks its
 * server where an address leads, this app has none and understands the address in the page (pageOfAddress()).
 *
 * Behaviour:
 *   - navigating the app: the input changes at once (pushState / replaceState are wrapped once, below, the
 *     browser has no event for them);
 *   - first click into the input selects all, the next one places the cursor, a drag keeps its selection;
 *   - cmd / ctrl + L: focus and select all (in a tab the browser takes that key for its own bar);
 *   - typing: the input stops following the page until it is left. Esc or leaving it: back to the page;
 *   - Enter: goes there with a real navigation (a project with changes not saved asks first). The address the
 *     window is on already: reload. Not understood: a red input and the reason in a red tooltip, 8 s;
 *   - reload: location.reload(). Copy: what the input shows goes to the clipboard, a tooltip says so.
 *
 * Markup: back / forward are a button-group of the gcp-css skill, the tooltips are the ones of the
 * popover-react-tooltip skill shown from code (showPopover({ source })), the rest is ./UrlBar.css.
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

import { linkOfPage, pageOfAddress } from "./address.ts";
import type { Shown } from "./address.ts";
import { getProject } from "./store.ts";
import "./UrlBar.css";

const CHANGE = "app_urlbar_change";

// once for a window, also when the module is loaded again by the dev server
const flags = window as unknown as { __appUrlBarWrapped?: boolean };
if (!flags.__appUrlBarWrapped) {
  flags.__appUrlBarWrapped = true;
  for (const method of ["pushState", "replaceState"] as const) {
    const original = window.history[method];
    window.history[method] = function (this: History, ...args: Parameters<History["pushState"]>) {
      original.apply(this, args);
      window.dispatchEvent(new Event(CHANGE));
    };
  }
}

const subscribe = (listener: () => void) => {
  const names = [CHANGE, "popstate", "hashchange"];
  for (const name of names) window.addEventListener(name, listener);
  // the Navigation API of Chromium: the only thing knowing if there is a page to go back / forward to
  window.navigation?.addEventListener("currententrychange", listener);
  return () => {
    for (const name of names) window.removeEventListener(name, listener);
    window.navigation?.removeEventListener("currententrychange", listener);
  };
};

type Popover = HTMLElement & { showPopover(options?: { source?: HTMLElement }): void };

export default function UrlBar() {
  const id = useId();
  // each of the events only makes it render again: the link is always built from the address of the window
  const href = useSyncExternalStore(subscribe, () => window.location.href);
  const search = new URL(href).search;
  const projectId = new URLSearchParams(search).get("p");

  // the project of the page, read from the list: its name and the path a link gave
  const [shown, setShown] = useState<{ id: string; project: Shown } | null>(null);
  useEffect(() => {
    let dead = false;
    if (!projectId) return;
    getProject(projectId)
      .then((project) => {
        if (!dead && project) setShown({ id: projectId, project: { name: project.name, path: project.path } });
      })
      .catch(() => undefined);
    return () => {
      dead = true;
    };
    // href: a project renamed in its form is read again when the form is left
  }, [projectId, href]);

  const link = linkOfPage(search, shown && shown.id === projectId ? shown.project : undefined);

  // null: not edited, the link of the page is shown. A text: being edited
  const [text, setText] = useState<string | null>(null);
  const [refused, setRefused] = useState<string>();
  const [copyTip, setCopyTip] = useState("copied");

  const input = useRef<HTMLInputElement>(null);
  const copyButton = useRef<HTMLButtonElement>(null);
  const copyTipEl = useRef<HTMLSpanElement>(null);
  const errorTipEl = useRef<HTMLSpanElement>(null);
  const wasFocused = useRef(false);
  const timers = useRef<{ copy?: number; error?: number }>({});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "l") {
        e.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // a tooltip shown from code next to its source, hidden by a timer
  const tip = (element: HTMLSpanElement | null, source: HTMLElement | null, key: "copy" | "error", ms: number) => {
    if (!element || !source) return;
    window.clearTimeout(timers.current[key]);
    if (element.matches(":popover-open")) element.hidePopover();
    (element as Popover).showPopover({ source });
    timers.current[key] = window.setTimeout(() => {
      if (element.matches(":popover-open")) element.hidePopover();
      if (key === "error") setRefused(undefined);
    }, ms);
  };

  const go = () => {
    const page = pageOfAddress(text ?? link, new URL(window.location.href));
    if (page.ok) {
      const target = window.location.pathname + page.search;
      if (target === window.location.pathname + window.location.search) window.location.reload();
      else window.location.assign(target);
    } else {
      setRefused(page.error);
      // after the render which puts the text into the tooltip
      window.setTimeout(() => tip(errorTipEl.current, input.current, "error", 8000));
    }
  };

  const copy = async () => {
    let said = "copied";
    try {
      await navigator.clipboard.writeText(text ?? link);
    } catch (e) {
      said = `not copied: ${e instanceof Error ? e.message : String(e)}`;
    }
    setCopyTip(said);
    window.setTimeout(() => tip(copyTipEl.current, copyButton.current, "copy", 1200));
  };

  return (
    <div className="app_urlbar" data-testid="urlbar">
      <div className="gcp-css gcp-small button-group app_urlbar_history">
        <button
          type="button"
          disabled={!window.navigation?.canGoBack}
          onClick={() => window.history.back()}
          aria-label="back"
          data-testid="urlbar-back"
        >
          <span className="gcp-icon" data-icon="arrow-left" />
        </button>
        <button
          type="button"
          disabled={!window.navigation?.canGoForward}
          onClick={() => window.history.forward()}
          aria-label="forward"
          data-testid="urlbar-forward"
        >
          <span className="gcp-icon" data-icon="arrow-right" />
        </button>
      </div>
      <input
        ref={input}
        type="text"
        className={refused ? "app_urlbar_refused" : undefined}
        value={text ?? link}
        spellCheck={false}
        autoComplete="off"
        aria-label="the address: a link to what this window shows"
        data-testid="urlbar-input"
        onFocus={() => setText(link)}
        onChange={(e) => {
          setText(e.target.value);
          setRefused(undefined);
        }}
        onBlur={() => {
          setText(null);
          setRefused(undefined);
        }}
        // before the input gets the focus: it can still tell whether it had it
        onMouseDown={(e) => {
          wasFocused.current = document.activeElement === e.currentTarget;
        }}
        // after the browser placed the cursor: a first click which selected nothing selects all
        onClick={(e) => {
          const element = e.currentTarget;
          if (!wasFocused.current && element.selectionStart === element.selectionEnd) element.select();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") go();
          if (e.key === "Escape") e.currentTarget.blur();
        }}
      />
      <button
        type="button"
        className="app_urlbar_reload"
        onClick={() => window.location.reload()}
        aria-label="reload this page"
        data-testid="urlbar-reload"
      >
        <span className="gcp-icon" data-icon="reload" />
      </button>
      <button ref={copyButton} type="button" onClick={copy} aria-label="copy the address" data-testid="urlbar-copy">
        <span className="gcp-icon" data-icon="copy" />
      </button>
      <span
        ref={copyTipEl}
        id={`${id}-copy`}
        popover="hint"
        data-popover=""
        className="bottom-right app_urlbar_tip"
        data-testid="urlbar-copied"
      >
        {copyTip}
      </span>
      <span
        ref={errorTipEl}
        id={`${id}-error`}
        popover="hint"
        data-popover=""
        className="bottom-left app_urlbar_tip app_urlbar_tip_error"
        data-testid="urlbar-error"
      >
        {refused}
      </span>
    </div>
  );
}
