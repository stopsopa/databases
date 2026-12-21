/**
 * The example projects (real directories next to src/, each with a README.md) bundled into the app as texts:
 *
 *   "plain"       ../example-plain/   the three JSON files and project.json, no extension
 *   "extension"   ../example-extension/         the same + own types, a custom row and css (a "PII" mark)
 *
 *   - the dashboard: writeExample() writes one of them to a directory;
 *   - "Create from template" of the form: template() gives one file of the extension of ../example-extension/.
 *
 * Left out: the .js files the app itself generates when such directory is opened as a project, and wc/ (the
 * sources of the component somebody copied there for the types in the editor).
 */

import { CONFIG_FILE } from "./config.ts";
import type { ExtensionKey } from "./config.ts";
import { readText, writeText } from "./fs.ts";
import type { Dir } from "./fs.ts";

type Texts = Record<string, string>;

// path in the example ("extension/view.ts") to its text
const files = (modules: Texts, prefix: string): Texts =>
  Object.fromEntries(Object.entries(modules).map(([path, text]) => [path.replace(prefix, ""), text]));

const REPOSITORY = "https://github.com/stopsopa/databases/tree/main/pwa";

export const EXAMPLES = {
  plain: {
    title: "The plain one",
    text: "A small schema of a blog and nothing else: the three JSON files and project.json. Colors of rows and notes in markdown are there in every project.",
    button: "Create the plain example in a directory...",
    url: `${REPOSITORY}/example-plain`,
    files: files(
      import.meta.glob("../example-plain/**/*", { query: "?raw", import: "default", eager: true }) as Texts,
      "../example-plain/",
    ),
  },
  extension: {
    title: "With an extension",
    text: 'The same kind of project with own types and a custom row: a "PII" mark of a column holding personal data, kept in the schema.',
    button: "Create the example with an extension in a directory...",
    url: `${REPOSITORY}/example-extension`,
    files: files(
      import.meta.glob(["../example-extension/**/*", "!../example-extension/**/*.js", "!../example-extension/wc/**"], {
        query: "?raw",
        import: "default",
        eager: true,
      }) as Texts,
      "../example-extension/",
    ),
  },
};

export type ExampleId = keyof typeof EXAMPLES;

export const EXAMPLE_IDS = Object.keys(EXAMPLES) as ExampleId[];

const TEMPLATES: Record<ExtensionKey, string> = {
  types: "extension/types.ts",
  view: "extension/view.ts",
  css: "extension/theme.css",
};

export const template = (key: ExtensionKey) => EXAMPLES.extension.files[TEMPLATES[key]];

// Nothing is written when the directory already is a project. Returns the text of its project.json
export async function writeExample(dir: Dir, id: ExampleId): Promise<string> {
  if ((await readText(dir, CONFIG_FILE)) !== undefined) {
    throw new Error(`"${dir.name}" already has a ${CONFIG_FILE}: pick an empty directory for the example`);
  }
  const all = EXAMPLES[id].files;
  for (const [path, text] of Object.entries(all)) await writeText(dir, path, text);
  return all[CONFIG_FILE];
}
