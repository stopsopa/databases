/**
 * Demo "wc" of the web component <db-diagram> (src/wc/), listed in ../Demos.tsx.
 *
 * The page is React only because all demos are, the diagram is not: it is the custom element, created by
 * the browser, and everything this file does with it is plain DOM, the way any page without a framework would
 * (see setup() below): properties to give it the documents, events to collect what changed.
 *
 * The documents are the same files as in the demo "disk" (api.ts: data/schema.json, data/positions.json,
 * data/notes.json), each event is written to its file.
 *
 * The two checkboxes show the rest of the interface of the element:
 *   "Custom rows"  a function injected as renderRow: the default row + a star kept in the metadata of the column
 *   "Custom css"   css injected into the shadow root through the property `css`
 */

import { useEffect, useRef, useState } from "react";
import { defaultRenderRow, h, rowExtra } from "../../wc/index.ts";
import type { DbDiagramElement, DbNotes, DbPositions, DbSchema, RowRenderer } from "../../wc/index.ts";
import "./DemoWc.css";

const th = (msg: string) => new Error(`src/demo/wc/DemoWc.tsx error: ${msg}`);

// the type parameter of the element: the metadata of a column is the star
type DemoTypes = {
  schema: DbSchema<undefined, { starred?: boolean }>;
  positions: DbPositions;
  notes: DbNotes;
};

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

// The default row + a star. Called on every change with the same element: the star is created once
const starRow: RowRenderer<DemoTypes> = (props, row) => {
  defaultRenderRow(props, row);
  const extra = rowExtra(row);
  if (!extra) return;
  const starred = props.meta?.starred === true;
  const star = extra.querySelector("button") ?? extra.appendChild(h("button", { type: "button", class: "star" }, "★"));
  star.classList.toggle("on", starred);
  star.setAttribute("aria-label", starred ? "Remove the star" : "Star the column");
  // no star: no metadata at all, instead of { starred: false } in every column
  star.onclick = () => props.onMeta(starred ? undefined : { ...props.meta, starred: true });
};

// injected into the shadow root: the classes are the ones of src/wc/db-diagram.css
const CUSTOM_CSS = `
  .star { padding: 0 2px; border: 0; background: none; color: var(--dbd-line); font-size: 13px; line-height: 1; }
  .star.on { color: #e0a100; }
`;

const THEME_CSS = `
  .dbd-table { border-radius: 0; border-width: 2px; border-color: var(--dbd-text); box-shadow: 4px 4px 0 var(--dbd-text); }
  .dbd-header { border-radius: 0; text-transform: uppercase; letter-spacing: 0.5px; }
  .dbd-relation-line { stroke-dasharray: 6 4; }
`;

/**
 * Everything what is done with the element, in plain DOM. Returns the function undoing it.
 */
function setup(diagram: DbDiagramElement<DemoTypes>, setStatus: (status: string) => void) {
  // requests go one after another, so the files end up with what was emitted last
  let queue: Promise<unknown> = Promise.resolve();
  const enqueue = (label: string, job: () => Promise<unknown>) => {
    queue = queue
      .then(job)
      .then(() => setStatus(`${label} at ${new Date().toLocaleTimeString()}`))
      .catch((e: unknown) => setStatus(e instanceof Error ? e.message : String(e)));
  };

  // in: properties, objects straight from JSON
  enqueue("loaded from the disk", async () => {
    const data = await request("GET", "/api/diagram");
    diagram.schemas = data.schema;
    diagram.positions = data.positions ?? undefined;
    diagram.notes = data.notes ?? undefined;
  });

  // out: events, objects ready to be dumped to JSON
  const off = [
    diagram.on("schemas", (schema) => enqueue("saved data/schema.json", () => request("PUT", "/api/schema", schema))),
    diagram.on("positions", (positions) =>
      enqueue("saved data/positions.json", () => request("PUT", "/api/positions", positions)),
    ),
    diagram.on("notes", (notes) => enqueue("saved data/notes.json", () => request("PUT", "/api/notes", notes))),
  ];
  return () => off.forEach((unsubscribe) => unsubscribe());
}

export default function DemoWc() {
  const ref = useRef<DbDiagramElement>(null);
  // the tag in JSX is the element with the base types, here it is used with the types of this demo
  const element = () => ref.current as unknown as DbDiagramElement<DemoTypes>;
  const [status, setStatus] = useState("loading...");
  const [stars, setStars] = useState(false);
  const [theme, setTheme] = useState(false);

  useEffect(() => setup(element(), setStatus), []);

  useEffect(() => {
    const diagram = element();
    diagram.renderRow = stars ? starRow : undefined;
    diagram.css = theme ? [CUSTOM_CSS, THEME_CSS] : CUSTOM_CSS;
  }, [stars, theme]);

  return (
    <div className="demo-wc">
      <header>
        <label>
          <input type="checkbox" className="check-stars" checked={stars} onChange={(e) => setStars(e.target.checked)} />
          Custom rows (renderRow + metadata)
        </label>
        <label>
          <input type="checkbox" className="check-theme" checked={theme} onChange={(e) => setTheme(e.target.checked)} />
          Custom css (injected into the shadow root)
        </label>
        <span className="app-status">{status}</span>
      </header>
      <div className="demo-wc-frame">
        <db-diagram ref={ref} />
      </div>
    </div>
  );
}
