/**
 * A link web+dbdiagram://... (./link.ts) opened while the app is already running: which window takes it.
 *
 * Why: every run of the cli opened one more window of the app (the user reported it on 2026-12-28). Now
 * "launch_handler": { "client_mode": "focus-existing" } of ../public/manifest.webmanifest makes the browser
 * give a new launch to the window of the app used last, instead of opening another one. The browser only
 * focuses that window and hands the address over here (window.launchQueue), the page decides what to do:
 *
 *   1. the link has window=new (`--new` of the cli): the address is opened in a new window. A window opened
 *      with no click can be blocked by the browser: then 2;
 *   2. otherwise this window goes to the address. A real navigation, on purpose: when the open project has
 *      changes not saved, the browser asks before leaving it (beforeunload of ./ProjectView.tsx).
 *
 * The first launch (no window of the app yet) opens a window at the address already, and is given here too:
 * nothing to do then. In a tab of a browser there is no launchQueue and no launch: nothing happens here.
 *
 * Importing this file is all it takes. Not covered by the smoke test: a launch needs the installed app.
 */
import { parseLink } from "./link.ts";

// not in the types of TypeScript
type LaunchQueue = { setConsumer: (consumer: (launch: { targetURL?: string }) => void) => void };

const queue = (window as unknown as { launchQueue?: LaunchQueue }).launchQueue;

// a reloaded page can be given the launch which opened it once more: right at the start, never later
const again = () => {
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return entry?.type !== "navigate" && performance.now() < 3000;
};

queue?.setConsumer(({ targetURL }) => {
  if (!targetURL || targetURL === location.href || again()) return;
  const link = new URL(targetURL).searchParams.get("link");
  const wantsNew = link ? parseLink(link).values.window === "new" : false;
  if (wantsNew && window.open(targetURL, "_blank")) return;
  location.assign(targetURL);
});
