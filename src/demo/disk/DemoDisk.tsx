/**
 * Demo "disk" of <DbDiagram /> (src/dbdiagram/DbDiagram.tsx), listed in ../Demos.tsx: the documents of the diagram
 * kept in files on the disk.
 *
 * Loads the three JSON documents from the disk through api.ts (data/schema.json, data/positions.json,
 * data/notes.json), gives them to
 * the component and writes back what the component emits, each event to its own file:
 *
 *   onSchemas   -> PUT /api/schema     -> data/schema.json
 *   onPositions -> PUT /api/positions -> data/positions.json
 *   onNotes     -> PUT /api/notes      -> data/notes.json
 *
 * "Custom rows" swaps the function rendering a row for StarRow.tsx: an example of renderRow and of the metadata
 * (`meta` of a column), which ends up in data/schema.json like everything else.
 *
 * The panel on the right shows the documents live and is editable: the diagram follows the JSON and the JSON
 * follows the diagram. "Reset positions" removes data/positions.json, the component then gets nothing in
 * `positions` and falls back to the cascade layout.
 */

import { useEffect, useRef, useState } from "react";
import DbDiagram from "../../dbdiagram/DbDiagram.tsx";
import { formatIssue, validateNotes, validatePositions, validateSchema } from "../../wc/schema.ts";
import type { DbNotes, DbPositions, DbSchema, Result } from "../../wc/schema.ts";
import StarRow from "./StarRow.tsx";
import type { DemoTypes } from "./StarRow.tsx";
import "./DemoDisk.css";

const th = (msg: string) => new Error(`src/demo/disk/DemoDisk.tsx error: ${msg}`);

// The star of StarRow.tsx. It is rendered inside of the diagram, which is a shadow root: the css of this page
// doesn't reach it, the styles go in through the prop `css`
const STAR_CSS = `
  .app-star { padding: 0 2px; border: 0; background: none; color: var(--dbd-line); font-size: 13px; line-height: 1; }
  .app-star.app-on { color: #e0a100; }
`;

const pretty = (value: unknown) => (value === undefined ? "" : JSON.stringify(value, null, 2));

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

type Doc = {
  // what the component gets: parsed JSON, undefined = nothing
  value: unknown;
  // what the textarea shows, differs from the value while it is being edited into something not valid
  text: string;
  // why the text is not applied
  error: string | null;
};

const doc = (value: unknown): Doc => ({ value, text: pretty(value), error: null });

function DemoDisk() {
  const [schema, setSchema] = useState<Doc | null>(null);
  const [positions, setPositions] = useState<Doc>(doc(undefined));
  const [notes, setNotes] = useState<Doc>(doc(undefined));
  // a new key mounts a fresh component, which aligns the view to the top left corner of the tables again
  const [mount, setMount] = useState(0);
  const [status, setStatus] = useState("loading...");
  const [panel, setPanel] = useState(true);
  // the custom row of the demo (StarRow.tsx) instead of the default one
  const [stars, setStars] = useState(false);

  // requests go one after another, so the files end up with what was emitted last
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const enqueue = (label: string, job: () => Promise<unknown>) => {
    queue.current = queue.current
      .then(job)
      .then(() => setStatus(`${label} at ${new Date().toLocaleTimeString()}`))
      .catch((e: unknown) => setStatus(e instanceof Error ? e.message : String(e)));
    return queue.current;
  };

  const load = () =>
    enqueue("loaded from the disk", async () => {
      const data = await request("GET", "/api/diagram");
      setSchema(doc(data.schema));
      setPositions(doc(data.positions ?? undefined));
      setNotes(doc(data.notes ?? undefined));
      setMount((n) => n + 1);
    });

  const loadRef = useRef(load);

  useEffect(() => {
    loadRef.current();
  }, []);

  const saveSchema = (next: DbSchema) => enqueue("saved data/schema.json", () => request("PUT", "/api/schema", next));

  const savePositions = (next: DbPositions) =>
    enqueue("saved data/positions.json", () => request("PUT", "/api/positions", next));

  const saveNotes = (next: DbNotes) => enqueue("saved data/notes.json", () => request("PUT", "/api/notes", next));

  const resetPositions = () => {
    setPositions(doc(undefined));
    setMount((n) => n + 1);
    enqueue("removed data/positions.json", () => request("DELETE", "/api/positions"));
  };

  // text typed in the panel: applied (and saved) only when it is a valid document
  const parse = <T,>(text: string, validate: (v: unknown) => Result<T>): { value: T } | { error: string } => {
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch (e) {
      return { error: (e as Error).message };
    }
    const result = validate(json);
    return result.ok ? { value: result.value } : { error: result.issues.map(formatIssue).join("\n") };
  };

  const editSchema = (text: string) => {
    const result = parse(text, validateSchema);
    if ("error" in result) return setSchema((d) => d && { ...d, text, error: result.error });
    setSchema({ value: result.value, text, error: null });
    saveSchema(result.value);
  };

  const editPositions = (text: string) => {
    const result = parse(text, validatePositions);
    if ("error" in result) return setPositions((d) => ({ ...d, text, error: result.error }));
    setPositions({ value: result.value, text, error: null });
    savePositions(result.value);
  };

  const editNotes = (text: string) => {
    const result = parse(text, validateNotes);
    if ("error" in result) return setNotes((d) => ({ ...d, text, error: result.error }));
    setNotes({ value: result.value, text, error: null });
    saveNotes(result.value);
  };

  return (
    <div className="app">
      <header className="app-bar">
        <button type="button" onClick={load}>
          Reload from the disk
        </button>
        <button type="button" onClick={resetPositions}>
          Reset positions
        </button>
        <button type="button" onClick={() => setPanel((v) => !v)}>
          {panel ? "Hide" : "Show"} JSON
        </button>
        <label className="app-check">
          <input type="checkbox" checked={stars} onChange={(e) => setStars(e.target.checked)} />
          Custom rows (metadata demo)
        </label>
        <span className="app-status">{status}</span>
      </header>

      <main className="app-main">
        <div className="app-diagram">
          {schema && (
            <DbDiagram<DemoTypes>
              key={mount}
              renderRow={stars ? StarRow : undefined}
              css={STAR_CSS}
              schemas={schema.value}
              positions={positions.value}
              onSchemas={(next) => {
                setSchema(doc(next));
                saveSchema(next);
              }}
              onPositions={(next) => {
                setPositions(doc(next));
                savePositions(next);
              }}
              notes={notes.value}
              onNotes={(next) => {
                setNotes(doc(next));
                saveNotes(next);
              }}
            />
          )}
        </div>

        {panel && schema && (
          <aside className="app-panel">
            <Editor title="data/schema.json" doc={schema} onChange={editSchema} />
            <Editor
              title="data/positions.json"
              doc={positions}
              onChange={editPositions}
              placeholder="no file yet: cascade layout"
            />
            <Editor title="data/notes.json" doc={notes} onChange={editNotes} placeholder="no file yet: no notes" />
          </aside>
        )}
      </main>
    </div>
  );
}

function Editor(props: { title: string; doc: Doc; onChange: (text: string) => void; placeholder?: string }) {
  const { title, doc, onChange, placeholder } = props;
  return (
    <section className="app-editor">
      <h2>{title}</h2>
      <textarea
        spellCheck={false}
        value={doc.text}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {doc.error && <pre className="app-error">{doc.error}</pre>}
    </section>
  );
}

export default DemoDisk;
