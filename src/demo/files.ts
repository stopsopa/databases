/**
 * Where the demos keep the three JSON documents of the diagram. Two cases, recognised when loading:
 *
 *   with the server     xx dev / xx prod: api.ts reads and writes data/schema.json, data/positions.json and
 *                       data/notes.json (GET /api/diagram, PUT /api/<name>, DELETE /api/positions)
 *   static host         GitHub Pages...: there is no /api (404, or something which is not JSON), so the demos
 *                       get the copy of data/*.json which was bundled when building, and nothing is saved:
 *                       changes live as long as the page
 *
 * Every function resolves with a sentence saying what happened, for the status line of the demo.
 */

const th = (msg: string) => new Error(`src/demo/files.ts error: ${msg}`);

export type DocumentName = "schema" | "positions" | "notes";

// undefined: there is no such file
export type Loaded = Record<DocumentName, unknown> & { status: string };

// set by loadDocuments(): no server behind the page
let detached = false;

const STATIC = "static page, no server";

// data/*.json as they were when building, each in a chunk loaded only on a static host.
// A glob (not three imports), because positions.json and notes.json don't have to exist
const bundled = import.meta.glob<{ default: unknown }>("../../data/*.json");

async function fromBundle(name: DocumentName): Promise<unknown> {
  const load = bundled[`../../data/${name}.json`];
  return load ? (await load()).default : undefined;
}

async function request(method: string, url: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => undefined);
  if (!res.ok) throw th(`${method} ${url} responded with ${res.status}: ${JSON.stringify(json)}`);
  return json;
}

export async function loadDocuments(): Promise<Loaded> {
  const res = await fetch("/api/diagram").catch(() => null);
  const json = res && (res.headers.get("Content-Type") ?? "").includes("json");

  if (res && res.ok && json) {
    detached = false;
    const data = await res.json();
    return {
      schema: data.schema ?? undefined,
      positions: data.positions ?? undefined,
      notes: data.notes ?? undefined,
      status: "loaded from the disk",
    };
  }

  // the server answered and it is the api saying something is wrong: not a static host
  if (res && json) throw th(`GET /api/diagram responded with ${res.status}: ${await res.text()}`);

  detached = true;
  return {
    schema: await fromBundle("schema"),
    positions: await fromBundle("positions"),
    notes: await fromBundle("notes"),
    status: `${STATIC}: loaded what was in data/ when it was built`,
  };
}

export async function saveDocument(name: DocumentName, value: unknown): Promise<string> {
  if (detached) return `${STATIC}: ${name}.json is not saved`;
  await request("PUT", `/api/${name}`, value);
  return `saved data/${name}.json`;
}

export async function removePositions(): Promise<string> {
  if (detached) return `${STATIC}: nothing to remove`;
  await request("DELETE", "/api/positions");
  return "removed data/positions.json";
}
