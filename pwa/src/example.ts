/**
 * The example project (../example/, a real directory with a README.md) bundled into the app as texts, for:
 *   - "Create the example in a directory" of the dashboard: writeExample() writes all of it to a directory;
 *   - "Create from template" of the form: template() gives one file of its extension.
 * Left out: the .js files the app itself generates when that directory is opened as a project, and wc/ (the
 * sources of the component somebody copied there for the types in the editor).
 */

import { CONFIG_FILE } from "./config.ts";
import type { ExtensionKey } from "./config.ts";
import { readText, writeText } from "./fs.ts";
import type { Dir } from "./fs.ts";

const modules = import.meta.glob(["../example/**/*", "!../example/**/*.js", "!../example/wc/**"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

// path in the example ("extension/view.ts") to its text
const FILES = Object.fromEntries(
  Object.entries(modules).map(([path, text]) => [path.replace("../example/", ""), text]),
);

export const EXAMPLE_URL = "https://github.com/stopsopa/databases/tree/main/pwa/example";

const TEMPLATES: Record<ExtensionKey, string> = {
  types: "extension/types.ts",
  view: "extension/view.ts",
  css: "extension/theme.css",
};

export const template = (key: ExtensionKey) => FILES[TEMPLATES[key]];

// Nothing is written when the directory already is a project. Returns the text of its project.json
export async function writeExample(dir: Dir): Promise<string> {
  if ((await readText(dir, CONFIG_FILE)) !== undefined) {
    throw new Error(`"${dir.name}" already has a ${CONFIG_FILE}: pick an empty directory for the example`);
  }
  for (const [path, text] of Object.entries(FILES)) await writeText(dir, path, text);
  return FILES[CONFIG_FILE];
}
