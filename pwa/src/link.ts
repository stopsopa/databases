/**
 * Links to the app: web+dbdiagram://open?name=Shop&dir=/Users/me/shop&color=%232e7d32...
 *
 * Why: to open the app on a project from outside of it, a terminal first of all (../cli/dbdiagram.ts builds
 * such a link and opens it), also a link of a README or of another tool.
 *
 * How it gets here: "protocol_handlers" of ../public/manifest.webmanifest makes the installed app the handler
 * of the protocol, the browser then opens "./?link=<the whole link, encoded>". With no installed app the same
 * address can be opened by hand, which is what the smoke test and `--app` of the cli do. ./App.tsx reads the
 * param "link" and decides (the project is known: opened, not known: its directory is picked first).
 *
 * The limit all of it is built around: a page can't open a directory by its path, only the user can, in the
 * dialog of the browser. So `dir` is a text: shown to the user to pick that directory, and remembered with the
 * project (`path` of ./store.ts) to find it by the next link.
 *
 * The parameters (KEEP IN STEP with OPTIONS of ../cli/dbdiagram.ts, the README and ../../PWA.md):
 *
 *   name                                    the name of the project, also what a known project is found by
 *   dir                                     the absolute path of its directory
 *   color                                   "#2e7d32" or "2e7d32"
 *   variant                                 "compact" | "comfortable"
 *   schema, positions, meta                 the file of each document, relative to the directory
 *   schema_save, positions_save, meta_save  "auto" | "manual"
 *   types, view, css                        the files of the extension, relative to the directory
 *   window                                  "new": a new window of the app for it (./launch.ts). Not a setting
 *
 * A link alone never writes a project.json: the parameters fill a form, the user saves it. For a directory
 * which is not a project yet it is the form of a new project, for a project which exists the form of its
 * settings, shown only when the link asks for something else than its project.json has (the user asked for it
 * on 2026-12-28: `--name "Other"` on an existing project was expected to rename it).
 */

import { EXTENSION_KEYS, KINDS } from "./config.ts";
import type { ProjectConfig } from "./config.ts";
import { pathIssue } from "./fs.ts";
import { VARIANTS } from "./wc/index.ts";
import type { Variant } from "./wc/index.ts";

export const PROTOCOL = "web+dbdiagram";

export type Link = {
  name?: string;
  // no slash at its end
  dir?: string;
  // every parameter of the link, `name` and `dir` too
  values: Record<string, string>;
};

/**
 * The text of the param "link" to its parameters. Everything up to the first "?" is skipped, so the whole
 * link ("web+dbdiagram://open?name=a") and its query alone ("name=a") are both fine.
 */
export function parseLink(text: string): Link {
  const at = text.indexOf("?");
  const values: Record<string, string> = {};
  for (const [key, value] of new URLSearchParams(text.slice(at + 1))) {
    if (value.trim()) values[key] = value.trim();
  }
  const link: Link = { values };
  if (values.name) link.name = values.name;
  const dir = values.dir?.replace(/[\\/]+$/, "");
  if (dir) link.dir = dir;
  return link;
}

// parameters of a link which are not settings of a project (`name` is one: it is the name in project.json too)
const NOT_SETTINGS = ["dir", "window"];

// does the link ask for settings of the project, or only names a directory
export const hasOptions = (link: Link) => Object.keys(link.values).some((key) => !NOT_SETTINGS.includes(key));

// the last part of a path, of unix and of windows
export const baseName = (path: string) => path.split(/[\\/]/).pop() ?? path;

/**
 * The config of a new project with the parameters of a link put over it. What can't be used is not applied
 * and is listed in `ignored`, for the user to see in the form.
 */
export function applyLink(config: ProjectConfig, link: Link): { config: ProjectConfig; ignored: string[] } {
  const next: ProjectConfig = structuredClone(config);
  const ignored: string[] = [];
  const known = new Set(["name", ...NOT_SETTINGS]);

  const take = (key: string, apply: (value: string) => string | undefined) => {
    known.add(key);
    const value = link.values[key];
    if (value === undefined) return;
    const issue = apply(value);
    if (issue) ignored.push(`${key}: ${issue}`);
  };

  if (link.name) next.name = link.name;

  take("color", (value) => {
    const color = value.startsWith("#") ? value : `#${value}`;
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) return 'expected a color like "#1a73e8"';
    next.color = color.toLowerCase();
    return undefined;
  });

  take("variant", (value) => {
    if (!VARIANTS.includes(value as Variant)) return `expected one of ${VARIANTS.join(", ")}`;
    next.variant = value as Variant;
    return undefined;
  });

  const path = (value: string, set: (value: string) => void) => {
    const issue = pathIssue(value);
    if (issue) return `the path ${issue}`;
    set(value);
    return undefined;
  };

  for (const kind of KINDS) {
    take(kind, (value) => path(value, (file) => (next.documents[kind].file = file)));
    take(`${kind}_save`, (value) => {
      if (value !== "auto" && value !== "manual") return 'expected "auto" or "manual"';
      next.documents[kind].save = value;
      return undefined;
    });
  }

  for (const key of EXTENSION_KEYS) {
    take(key, (value) => path(value, (file) => (next.extension = { ...next.extension, [key]: file })));
  }

  for (const key of Object.keys(link.values)) {
    if (!known.has(key)) ignored.push(`${key}: not a parameter of a link`);
  }

  return { config: next, ignored };
}
