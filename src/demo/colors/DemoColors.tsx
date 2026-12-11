/**
 * Demo "colors" of the web component <db-diagram> (src/wc/), listed in ../Demos.tsx: the standard type of
 * a column extended with metadata of our own, and the rendering of a row overridden to work with it.
 *
 *   the type       every column can carry  meta: { color: "#rrggbb" }      (ColorTypes below)
 *   the row        colorRow(), given to the element as renderRow: the default row + a color picker.
 *                  The picked color goes to the metadata (props.onMeta) and becomes the background of the row,
 *                  50% transparent
 *
 * So in data/schema.json a colored column looks like this, and that is all the diagram itself knows about it:
 * it carries `meta` along, what it means is decided here.
 *
 *   { "name": "email", "type": "varchar(255)", "meta": { "color": "#ff8800" } }
 *
 * On the right the three documents are shown live, each in its tab (the vanilla-tabs skill, ../tabs/). The bar
 * between the diagram and the documents can be dragged left and right to give either of them more room.
 *
 * The page is React only because all demos are: the diagram is the custom element and everything done with it
 * is plain DOM. The documents are the same files as in the other demos (api.ts), each event is written to
 * its file.
 */

import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { defaultRenderRow, h, rowExtra, setTip } from "../../wc/index.ts";
import type { DbDiagramElement, DbNotes, DbPositions, DbSchema, RowRenderer } from "../../wc/index.ts";
import { Tab, Tabs } from "../tabs/Tabs.tsx";
import "../tabs/vanilla-tabs.css";
import "./DemoColors.css";

const th = (msg: string) => new Error(`src/demo/colors/DemoColors.tsx error: ${msg}`);

// what this demo keeps with every column
type ColumnMeta = { color?: string };

// The type parameter of the element: the standard documents, with the metadata of a column being ours.
// Tables have no metadata here (undefined).
type ColorTypes = {
  schema: DbSchema<undefined, ColumnMeta>;
  positions: DbPositions;
  notes: DbNotes;
};

// the color at 50% of transparency
const half = (color: string) => `color-mix(in srgb, ${color} 50%, transparent)`;

/**
 * The row: the default one, plus a color picker and a button removing the color in the place the default row
 * has for additions. Called on every change with the same element, so the additions are created once and only
 * updated afterwards.
 */
const colorRow: RowRenderer<ColorTypes> = (props, row) => {
  defaultRenderRow(props, row);
  const extra = rowExtra(row);
  if (!extra) return;

  let picker = extra.querySelector<HTMLInputElement>("input");
  let clear = extra.querySelector<HTMLButtonElement>("button");
  if (!picker || !clear) {
    picker = extra.appendChild(h("input", { type: "color", class: "color-picker", "aria-label": "Color of the row" }));
    clear = extra.appendChild(
      h("button", { type: "button", class: "color-clear", "aria-label": "Remove the color" }, "×"),
    );
    setTip(picker, "Color of the row (kept in meta.color of the column)");
    setTip(clear, "Remove the color");
  }

  const color = props.meta?.color;
  row.style.background = color ? half(color) : "";
  picker.classList.toggle("unset", !color);
  // the input can't be empty: white stands for "no color", the rainbow (css) covers it
  const value = color ?? "#ffffff";
  if (picker.value !== value) picker.value = value;
  clear.hidden = !color;

  // the listeners are set on every call, so they always work with the current props
  // "input": every move in the picker, only a preview. "change": the picker is done, the color is kept
  picker.oninput = () => (row.style.background = half(picker.value));
  picker.onchange = () => props.onMeta({ ...props.meta, color: picker.value });
  // no color: no metadata at all, instead of an empty object in every column
  clear.onclick = () => {
    const rest = { ...props.meta };
    delete rest.color;
    props.onMeta(Object.keys(rest).length ? rest : undefined);
  };
};

// injected into the shadow root of the element: the css of the page doesn't reach the rows
const CSS = `
  .color-picker {
    flex: none;
    width: 16px;
    height: 16px;
    padding: 0;
    border: 1px solid var(--dbd-line);
    border-radius: 50%;
    background: none;
    cursor: pointer;
    overflow: hidden;
  }
  .color-picker::-webkit-color-swatch-wrapper { padding: 0; }
  .color-picker::-webkit-color-swatch { border: 0; border-radius: 50%; }
  .color-picker::-moz-color-swatch { border: 0; border-radius: 50%; }
  /* no color yet: a rainbow instead of the white the input would show */
  .color-picker.unset::-webkit-color-swatch { background: conic-gradient(#f33, #fc0, #3c3, #0cc, #36f, #c3f, #f33) !important; }
  .color-picker.unset::-moz-color-swatch { background: conic-gradient(#f33, #fc0, #3c3, #0cc, #36f, #c3f, #f33) !important; }
  .color-clear {
    padding: 0 2px;
    border: 0;
    background: none;
    color: var(--dbd-text);
    font-size: 14px;
    line-height: 1;
  }
`;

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

/**
 * Everything what is done with the element, in plain DOM. Returns the function undoing it.
 */
// the three documents as they are now, to show them next to the diagram
type Documents = { schema?: unknown; positions?: unknown; notes?: unknown };

function setup(
  diagram: DbDiagramElement<ColorTypes>,
  setStatus: (status: string) => void,
  show: (documents: Documents) => void,
) {
  diagram.renderRow = colorRow;
  diagram.css = CSS;

  // requests go one after another, so the files end up with what was emitted last
  let queue: Promise<unknown> = Promise.resolve();
  const enqueue = (label: string, job: () => Promise<unknown>) => {
    queue = queue
      .then(job)
      .then(() => setStatus(`${label} at ${new Date().toLocaleTimeString()}`))
      .catch((e: unknown) => setStatus(e instanceof Error ? e.message : String(e)));
  };

  enqueue("loaded from the disk", async () => {
    const data = await request("GET", "/api/diagram");
    diagram.schemas = data.schema;
    diagram.positions = data.positions ?? undefined;
    diagram.notes = data.notes ?? undefined;
    show({ schema: data.schema, positions: data.positions ?? undefined, notes: data.notes ?? undefined });
  });

  const off = [
    // schema is typed: schema.tables[0].columns[0].meta?.color is string | undefined
    diagram.on("schemas", (schema) => {
      show({ schema });
      enqueue("saved data/schema.json", () => request("PUT", "/api/schema", schema));
    }),
    diagram.on("positions", (positions) => {
      show({ positions });
      enqueue("saved data/positions.json", () => request("PUT", "/api/positions", positions));
    }),
    diagram.on("notes", (notes) => {
      show({ notes });
      enqueue("saved data/notes.json", () => request("PUT", "/api/notes", notes));
    }),
  ];
  return () => off.forEach((unsubscribe) => unsubscribe());
}

const pretty = (value: unknown) => (value === undefined ? "" : JSON.stringify(value, null, 2));

// the width of the panel with the documents: what it starts with and how far the bar can be dragged
const PANEL_START = 420;
const PANEL_MIN = 180;
// what has to stay for the diagram
const DIAGRAM_MIN = 240;

export default function DemoColors() {
  const ref = useRef<DbDiagramElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("loading...");
  const [documents, setDocuments] = useState<Documents>({});
  const [panel, setPanel] = useState(PANEL_START);
  const [resizing, setResizing] = useState(false);

  useEffect(() => {
    // the tag in JSX is the element with the base types, here it is used with the types of this demo
    const diagram = ref.current as unknown as DbDiagramElement<ColorTypes>;
    return setup(diagram, setStatus, (changed) => setDocuments((all) => ({ ...all, ...changed })));
  }, []);

  // dragging the bar between the diagram and the documents: left gives the documents more room, right less
  const startResize = (e: ReactPointerEvent) => {
    e.preventDefault();
    const start = panel;
    const sx = e.clientX;
    const room = (mainRef.current?.clientWidth ?? 0) - DIAGRAM_MIN;
    setResizing(true);
    const move = (ev: PointerEvent) => {
      setPanel(Math.max(PANEL_MIN, Math.min(Math.max(PANEL_MIN, room), start - (ev.clientX - sx))));
    };
    const up = () => {
      setResizing(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  return (
    <div className="demo-colors">
      <header>
        <span>
          Every row has a color picker: the color is kept in <code>meta.color</code> of the column and painted as the
          background of the row at 50% of transparency.
        </span>
        <span className="app-status">{status}</span>
      </header>
      <div ref={mainRef} className={`demo-colors-main${resizing ? " resizing" : ""}`}>
        <div className="demo-colors-frame">
          <db-diagram ref={ref} />
        </div>
        <div
          className="demo-colors-bar"
          role="separator"
          aria-orientation="vertical"
          aria-label="Drag to resize the panel with the documents"
          onPointerDown={startResize}
        />
        <aside className="demo-colors-json" style={{ width: panel }}>
          <Tabs>
            <Tab label="schema.json">
              <pre>{pretty(documents.schema)}</pre>
            </Tab>
            <Tab label="positions.json">
              <pre>{pretty(documents.positions) || "no file yet: cascade layout"}</pre>
            </Tab>
            <Tab label="notes.json">
              <pre>{pretty(documents.notes) || "no file yet: no notes"}</pre>
            </Tab>
          </Tabs>
        </aside>
      </div>
    </div>
  );
}
