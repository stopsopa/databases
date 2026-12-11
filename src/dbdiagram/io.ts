/**
 * Saving the documents of <DbDiagram /> to files of the user and loading them back, all in the browser.
 *
 * Three formats, the same for both directions:
 *
 *   "files"     separate files: schema.json, positions.json, notes.json
 *   "zip"       one archive with these three files in it
 *   "combined"  one JSON file: { "schema": ..., "positions": ..., "notes": ... }
 *
 *   saveDocuments(documents, "zip", "dbdiagram");       // starts the download(s)
 *   const { documents, errors } = await readFiles(files);  // files: File[] picked by the user
 *
 * readFiles() doesn't have to be told the format: an archive is recognised by its content, a JSON by its shape
 * (the combined one has no "tables"), a single document by the name of its file (schema / positions / notes
 * in it) and, when the name says nothing, by what its "tables" look like. So it takes any mix: one zip, one
 * combined file, one to three separate files, also only some of the documents (only positions.json).
 * Every document is validated (./schema.ts): with any error nothing should be loaded, the caller decides.
 */

import { formatIssue, validateNotes, validatePositions, validateSchema } from "./schema.ts";
import type { DbNotes, DbPositions, DbSchema, Result } from "./schema.ts";
import { unzip, zip } from "./zip.ts";

export type Documents = { schema: DbSchema; positions: DbPositions; notes: DbNotes };

export type Format = "files" | "zip" | "combined";

type Kind = keyof Documents;

const KINDS: Kind[] = ["schema", "positions", "notes"];

const VALIDATORS: { [K in Kind]: (input: unknown) => Result<Documents[K]> } = {
  schema: validateSchema,
  positions: validatePositions,
  notes: validateNotes,
};

const pretty = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // the download has already started, the browser keeps what it needs
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const json = (text: string) => new Blob([text], { type: "application/json" });

/**
 * name: of the archive and of the combined file (without the extension). Separate files are always
 * schema.json, positions.json, notes.json: that is how they are recognised when loaded.
 */
export async function saveDocuments(documents: Documents, format: Format, name: string) {
  if (format === "combined") return download(`${name}.json`, json(pretty(documents)));

  const files = KINDS.map((kind) => ({ name: `${kind}.json`, text: pretty(documents[kind]) }));

  if (format === "files") {
    // one download after another: the browser may ask once if the page is allowed to download several files
    for (const file of files) download(file.name, json(file.text));
    return;
  }

  const encoder = new TextEncoder();
  download(`${name}.zip`, await zip(files.map((file) => ({ name: file.name, data: encoder.encode(file.text) }))));
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// which document it is: by the name of the file first, by the look of "tables" when the name says nothing
function kindOf(name: string, value: Record<string, unknown>): Kind | undefined {
  const base = (name.split("/").pop() ?? name).toLowerCase();
  const named = KINDS.filter((kind) => base.includes(kind));
  if (named.length === 1) return named[0];

  const tables = value.tables;
  if (Array.isArray(tables)) return "schema";
  if (!isObject(tables)) return undefined;
  const entries = Object.values(tables).filter(isObject);
  if (entries.some((entry) => "x" in entry || "y" in entry)) return "positions";
  if (entries.some((entry) => "note" in entry || "columns" in entry)) return "notes";
  return undefined;
}

export async function readFiles(files: File[]): Promise<{ documents: Partial<Documents>; errors: string[] }> {
  const documents: Partial<Documents> = {};
  const errors: string[] = [];

  const take = <K extends Kind>(kind: K, value: unknown, from: string) => {
    if (documents[kind]) return void errors.push(`${from}: ${kind} was given more than once`);
    const result = VALIDATORS[kind](value);
    if (result.ok) documents[kind] = result.value;
    else errors.push(`${from}: invalid ${kind}: ${result.issues.map(formatIssue).join(", ")}`);
  };

  const takeJson = (name: string, text: string) => {
    let value: unknown;
    try {
      value = JSON.parse(text);
    } catch (e) {
      return void errors.push(`${name}: not a valid JSON: ${(e as Error).message}`);
    }
    if (!isObject(value)) return void errors.push(`${name}: expected a JSON object`);

    // the combined format: the documents are under their names
    if (!("tables" in value) && KINDS.some((kind) => kind in value)) {
      for (const kind of KINDS) {
        if (value[kind] !== undefined && value[kind] !== null) take(kind, value[kind], `${name} (${kind})`);
      }
      return;
    }

    const kind = kindOf(name, value);
    if (kind) take(kind, value, name);
    else errors.push(`${name}: can't tell if it is a schema, positions or notes (name the file after what it is)`);
  };

  for (const file of files) {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    // "PK": every zip starts with it
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
      takeJson(file.name, new TextDecoder().decode(bytes));
      continue;
    }
    try {
      // an archive made by another tool can carry more than our files (__MACOSX, .DS_Store...)
      const inside = (await unzip(buffer)).filter(
        (entry) => entry.name.toLowerCase().endsWith(".json") && !entry.name.startsWith("__MACOSX/"),
      );
      if (!inside.length) errors.push(`${file.name}: no .json file in the archive`);
      for (const entry of inside) takeJson(`${file.name}/${entry.name}`, new TextDecoder().decode(entry.data));
    } catch (e) {
      errors.push(`${file.name}: ${(e as Error).message}`);
    }
  }

  if (!errors.length && !KINDS.some((kind) => documents[kind])) errors.push("nothing to load was found");

  return { documents, errors };
}
