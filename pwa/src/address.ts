/**
 * The two translations of the address bar of the app (./UrlBar.tsx), pure functions with no DOM:
 *
 *   linkOfPage()     the page the window is on  ->  the link shown in the bar
 *   pageOfAddress()  what was typed in the bar  ->  the page to go to, or why not
 *
 * Why a link and not the real address: the page is on "?p=<id>", and that id is of the list of projects of
 * this browser only. Outside of it (a terminal, a note, another machine) it means nothing. A link of the
 * protocol of the app (./link.ts) names the project by its name and its directory, and can be opened from
 * anywhere:
 *
 *   the page                          shown in the bar
 *   (the dashboard)                   web+dbdiagram://open
 *   ?p=<id> (also with &e=1)          web+dbdiagram://open?name=Shop&dir=/Users/me/shop
 *                                     dir only when a link gave it before: a page can't ask a directory for its path
 *   ?p=<id>, not on the list          web+dbdiagram://open?p=<id>
 *   ?link=<a link>                    that link
 *
 * The design comes from the address bar of AgentsMD Studio (URL_BAR.md of that project), adapted: there is no
 * server here to ask, so the typed address is understood in the page.
 */
import { PROTOCOL } from "./link.ts";

// what the bar needs to know about the project of the page
export type Shown = { name: string; path?: string };

export function linkOfPage(search: string, project?: Shown): string {
  const params = new URLSearchParams(search);
  const link = params.get("link");
  if (link) return link.includes(":") ? link : `${PROTOCOL}://open?${link}`;
  const id = params.get("p");
  if (!id) return `${PROTOCOL}://open`;
  const out = new URLSearchParams();
  if (project) {
    out.set("name", project.name);
    if (project.path) out.set("dir", project.path);
  } else {
    out.set("p", id);
  }
  return `${PROTOCOL}://open?${out}`;
}

export type Page = { ok: true; search: string } | { ok: false; error: string };

const LOCAL = ["localhost", "127.0.0.1"];

/**
 * here: the address of the window. Accepted:
 *   - a link of the protocol: web+dbdiagram://open, ...open?name=...&dir=..., ...open?p=<id>
 *   - the address of the app itself, with any query: the one of this window, or any http://localhost:<port>
 *   - a query alone: ?p=<id>
 */
export function pageOfAddress(text: string, here: URL): Page {
  const value = text.trim();
  if (!value) return { ok: false, error: "The address is empty." };

  if (value.toLowerCase().startsWith(`${PROTOCOL}:`)) {
    const at = value.indexOf("?");
    const query = at < 0 ? "" : value.slice(at + 1);
    if (!query) return { ok: true, search: "" };
    const params = new URLSearchParams(query);
    // the id of a project of this browser: straight to it
    if (params.has("p") && [...params.keys()].every((key) => key === "p" || key === "e")) {
      return { ok: true, search: `?${params}` };
    }
    return { ok: true, search: `?link=${encodeURIComponent(value)}` };
  }

  if (value.startsWith("?")) return { ok: true, search: value };

  let url: URL | undefined;
  try {
    url = new URL(value);
  } catch {
    url = undefined;
  }
  const http = url && (url.protocol === "http:" || url.protocol === "https:");
  const mine = url && url.origin === here.origin && url.pathname === here.pathname;
  if (url && http && (mine || LOCAL.includes(url.hostname))) return { ok: true, search: url.search };

  return {
    ok: false,
    error: `Not an address of this app. Accepted: a link ${PROTOCOL}://open?..., the address of this window, or a query like ?p=...`,
  };
}
