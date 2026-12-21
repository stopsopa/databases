/**
 * project.json: the one file describing a project, kept in the root of its directory. Everything else the app
 * knows about a project is in it, every path in it is relative to it (rules of a path: pathIssue() of ./fs.ts).
 * Taking the directory to another machine and adding it to the dashboard there brings the whole setup.
 *
 *   {
 *     "version": 1,
 *     "name": "Shop database",
 *     "color": "#2e7d32",                         the color of the project in the app
 *     "variant": "compact",                       the look of the diagram: "compact" | "comfortable"
 *     "documents": {                              the three documents of <db-diagram>: where each is kept and
 *       "schema":    { "file": "data/schema.json",    "save": "auto" },      how it is saved: "auto" (every
 *       "positions": { "file": "data/positions.json", "save": "auto" },      change right away) or "manual"
 *       "meta":      { "file": "data/meta.json",      "save": "manual" }     (the save button)
 *     },
 *     "extension": {                              optional, each of the three too
 *       "types": "extension/types.ts",            the types of what the project keeps with tables and columns
 *       "view": "extension/view.ts",              renderRow / renderTable / renderNote / css (./extension.ts)
 *       "css": "extension/theme.css"              css of the diagram
 *     }
 *   }
 */

import { pathIssue } from "./fs.ts";
import { VARIANTS } from "./wc/index.ts";
import type { DbSchema, Variant } from "./wc/index.ts";

export const CONFIG_FILE = "project.json";

export const KINDS = ["schema", "positions", "meta"] as const;

export type Kind = (typeof KINDS)[number];

export type SaveMode = "auto" | "manual";

export const EXTENSION_KEYS = ["types", "view", "css"] as const;

export type ExtensionKey = (typeof EXTENSION_KEYS)[number];

export type ProjectConfig = {
  version: 1;
  name: string;
  color: string;
  variant: Variant;
  documents: Record<Kind, { file: string; save: SaveMode }>;
  extension?: Partial<Record<ExtensionKey, string>>;
};

// offered in the form, any other color can be picked too
export const COLORS = ["#1a73e8", "#2e7d32", "#e08a00", "#d93025", "#8e24aa", "#00838f", "#6d4c41", "#546e7a"];

export const defaultConfig = (name: string): ProjectConfig => ({
  version: 1,
  name,
  color: COLORS[0],
  variant: "compact",
  documents: {
    schema: { file: "schema.json", save: "auto" },
    positions: { file: "positions.json", save: "auto" },
    meta: { file: "meta.json", save: "auto" },
  },
});

// where "Create from template" puts a file of the extension when no path was typed
export const EXTENSION_DEFAULTS: Record<ExtensionKey, string> = {
  types: "extension/types.ts",
  view: "extension/view.ts",
  css: "extension/theme.css",
};

// what a new project starts with when its directory has no schema
export const STARTER_SCHEMA: DbSchema = {
  version: 1,
  tables: [
    {
      name: "users",
      columns: [
        { name: "id", type: "int", primaryKey: true, autoIncrement: true },
        { name: "email", type: "varchar(255)", unique: true },
      ],
    },
  ],
  relations: [],
};

// how every JSON file is written: the same as "Save" of the diagram does it
export const pretty = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export type ConfigResult = { ok: true; value: ProjectConfig } | { ok: false; issues: string[] };

export function validateConfig(input: unknown): ConfigResult {
  const issues: string[] = [];
  if (!isObject(input)) return { ok: false, issues: ["expected a JSON object"] };

  if (input.version !== 1) issues.push("version: expected 1");
  if (typeof input.name !== "string" || !input.name.trim()) issues.push("name: expected a text");
  if (typeof input.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(input.color)) {
    issues.push('color: expected a color like "#1a73e8"');
  }
  const variant = input.variant ?? "compact";
  if (!VARIANTS.includes(variant as Variant)) issues.push(`variant: expected one of ${VARIANTS.join(", ")}`);

  const path = (where: string, value: unknown, extensions: string[]) => {
    if (typeof value !== "string") return void issues.push(`${where}: expected a path`);
    const issue = pathIssue(value);
    if (issue) return void issues.push(`${where}: the path ${issue}`);
    if (!extensions.some((extension) => value.toLowerCase().endsWith(extension))) {
      issues.push(`${where}: expected a file ending with ${extensions.join(" or ")}`);
    }
  };

  const documents = {} as ProjectConfig["documents"];
  if (!isObject(input.documents)) {
    issues.push("documents: expected an object");
  } else {
    for (const kind of KINDS) {
      const entry = input.documents[kind];
      if (!isObject(entry)) {
        issues.push(`documents.${kind}: expected { "file": ..., "save": ... }`);
        continue;
      }
      path(`documents.${kind}.file`, entry.file, [".json"]);
      const save = entry.save ?? "auto";
      if (save !== "auto" && save !== "manual") issues.push(`documents.${kind}.save: expected "auto" or "manual"`);
      documents[kind] = { file: entry.file as string, save: save as SaveMode };
    }
    const files = KINDS.map((kind) => documents[kind]?.file).filter((file) => typeof file === "string");
    if (new Set(files).size !== files.length) issues.push("documents: two documents can't be kept in one file");
  }

  let extension: ProjectConfig["extension"];
  if (input.extension !== undefined && input.extension !== null) {
    if (!isObject(input.extension)) {
      issues.push("extension: expected an object");
    } else {
      extension = {};
      for (const key of EXTENSION_KEYS) {
        const value = input.extension[key];
        if (value === undefined || value === null || value === "") continue;
        path(`extension.${key}`, value, key === "css" ? [".css"] : [".ts", ".js"]);
        extension[key] = value as string;
      }
      if (!Object.keys(extension).length) extension = undefined;
    }
  }

  if (issues.length) return { ok: false, issues };

  const value: ProjectConfig = {
    version: 1,
    name: (input.name as string).trim(),
    color: (input.color as string).toLowerCase(),
    variant: variant as Variant,
    documents,
  };
  if (extension) value.extension = extension;
  return { ok: true, value };
}

// the text of project.json to the config, with everything what is wrong with it
export function parseConfig(text: string | undefined): ConfigResult {
  if (text === undefined) return { ok: false, issues: [`${CONFIG_FILE} was not found in the directory`] };
  try {
    return validateConfig(JSON.parse(text));
  } catch (e) {
    return { ok: false, issues: [`not a valid JSON: ${(e as Error).message}`] };
  }
}
