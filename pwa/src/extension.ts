/**
 * The extension of a project: files of its directory changing how the diagram draws and what it keeps
 * (`extension` of project.json, see ./config.ts and example-extension/README.md).
 *
 *   types   a .ts file with the types of the project. Only types: nothing of it runs
 *   view    a .ts file exporting any of: renderRow, renderTable, renderNote (the properties of <db-diagram>
 *           of the same names) and css (a string)
 *   css     a .css file, given to the property `css` of the diagram (before the css of the view)
 *
 * What a project doesn't bring is drawn by ./builtin.ts (what the app adds to every diagram), and the "default"
 * renderers a view imports from "db-diagram" are those too (./main.tsx).
 *
 * A browser can't run TypeScript, so every .ts file is transpiled here: the types are removed (sucrase) and the
 * result is written NEXT TO IT under the same name with .js (extension/view.ts makes extension/view.js). Only
 * that .js is loaded. It is written again only when it would differ. A path ending with .js is loaded as it is.
 *
 * The view imports the component by the name "db-diagram" (the import map of index.html + public/db-diagram.js
 * give it the instance the app runs). It is loaded from a blob, so it can't import other files of the
 * directory at runtime (`import type` is fine, it is removed).
 *
 * Nothing here throws: what went wrong is in `errors`, and the diagram runs with what could be loaded.
 */

// A static import on purpose, not import("sucrase"): a chunk loaded later has a name with a hash, a release
// replaces it, and a page opened before that release would ask for a file which is gone ("Failed to fetch
// dynamically imported module"). In the one file of the app it can't happen
import { transform } from "sucrase";

import type { ProjectConfig } from "./config.ts";
import { message, readText, writeText } from "./fs.ts";
import type { Dir } from "./fs.ts";
import type { NoteRenderer, RowRenderer, TableRenderer } from "./wc/index.ts";

export type Extension = {
  renderRow?: RowRenderer;
  renderTable?: TableRenderer;
  renderNote?: NoteRenderer;
  css: string[];
  errors: string[];
  // the files a change of which means: load the extension again
  watch: string[];
};

const isTs = (path: string) => /\.ts$/i.test(path);

export const jsPath = (path: string) => path.replace(/\.ts$/i, ".js");

const header = (path: string) =>
  `// Generated from ${path.split("/").pop()} by the DbDiagram app (the types removed). Don't edit: it is overwritten.\n`;

// the text of the .js to load for a path of project.json, undefined when there is no such file
async function javascript(dir: Dir, path: string): Promise<string | undefined> {
  const source = await readText(dir, path);
  if (source === undefined) throw new Error("the file was not found");
  if (!isTs(path)) return source;

  // only the types go: imports, exports and everything else stay as they were written
  const { code } = transform(source, { transforms: ["typescript"], disableESTransforms: true, filePath: path });
  const text = header(path) + code;
  const target = jsPath(path);
  if ((await readText(dir, target)) !== text) await writeText(dir, target, text);
  return text;
}

export async function loadExtension(dir: Dir, config: ProjectConfig): Promise<Extension> {
  const extension: Extension = { css: [], errors: [], watch: [] };
  const { types, view, css } = config.extension ?? {};

  if (css) {
    extension.watch.push(css);
    try {
      const text = await readText(dir, css);
      if (text === undefined) extension.errors.push(`${css}: the file was not found`);
      else extension.css.push(text);
    } catch (e) {
      extension.errors.push(`${css}: ${message(e)}`);
    }
  }

  if (types) {
    extension.watch.push(types);
    try {
      await javascript(dir, types);
    } catch (e) {
      extension.errors.push(`${types}: ${message(e)}`);
    }
  }

  if (view) {
    extension.watch.push(view);
    let url: string | undefined;
    try {
      const text = await javascript(dir, view);
      url = URL.createObjectURL(new Blob([text ?? ""], { type: "text/javascript" }));
      const module = (await import(/* @vite-ignore */ url)) as Record<string, unknown>;
      const exported = { ...(typeof module.default === "object" ? module.default : undefined), ...module } as Record<
        string,
        unknown
      >;
      for (const name of ["renderRow", "renderTable", "renderNote"] as const) {
        const value = exported[name];
        if (value === undefined) continue;
        if (typeof value === "function") extension[name] = value as never;
        else extension.errors.push(`${view}: ${name} has to be a function`);
      }
      if (typeof exported.css === "string") extension.css.push(exported.css);
      else if (exported.css !== undefined) extension.errors.push(`${view}: css has to be a string`);
    } catch (e) {
      extension.errors.push(`${view}: ${message(e)}`);
    } finally {
      if (url) URL.revokeObjectURL(url);
    }
  }

  return extension;
}
