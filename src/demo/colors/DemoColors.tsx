/**
 * Demo "colors" of the web component <db-diagram> (src/wc/), listed in ../Demos.tsx in the group of demos which EXTEND
 * the component: the standard type of
 * a column extended with data of our own kept in the METADATA document (meta.json, next to the notes: the
 * schema stays as it is), and the rendering of a row overridden to work with it.
 *
 *   the type       the metadata of every column can carry  data: { color: "#rrggbb" }      (ColorTypes below)
 *   the row        colorRow(), given to the element as renderRow: the default row + a color picker.
 *                  The picked color goes to the metadata (props.onData) and becomes the background of the row,
 *                  50% transparent
 *
 * So in data/meta.json a colored column looks like this, and that is all the diagram itself knows about it:
 * it carries `data` along (also when the column is renamed), what it means is decided here.
 *
 *   { "version": 1, "tables": { "users": { "columns": { "email": { "data": { "color": "#ff8800" } } } } } }
 *
 * The other place for data of the application, `extra` right in the schema, is shown by ../stars/ and
 * ../wc-custom/.
 *
 * On the right the three documents are shown live, each in its tab, behind a bar which can be dragged left and
 * right: the layout all demos share, ../split/Split.tsx.
 *
 * The page has two tabs (../page/DemoPage.tsx): the demo, and how to build it from scratch (./HowToColors.tsx).
 *
 * The page is React only because all demos are: the diagram is the custom element and everything done with it
 * is plain DOM. The documents are the same files as in the other demos (../files.ts), each event is written
 * to its file.
 */

import { useEffect, useRef, useState } from "react";
import { defaultRenderRow, h, rowExtra, setTip } from "../../wc/index.ts";
import type { DbDiagramElement, DbMeta, DbPositions, DbSchema, RowRenderer } from "../../wc/index.ts";
import { loadDocuments, saveDocument } from "../files.ts";
import { DemoPage } from "../page/DemoPage.tsx";
import { JsonTabs, Split } from "../split/Split.tsx";
import type { Documents } from "../split/Split.tsx";
import HowToColors from "./HowToColors.tsx";
import "./DemoColors.css";

// what this demo keeps with every column
type ColumnData = { color?: string };

// The type parameter of the element: the standard documents, with `data` of a column in the metadata being
// ours (DbMeta<data of a table, data of a column>). Tables have none here (undefined).
type ColorTypes = {
  schema: DbSchema;
  positions: DbPositions;
  meta: DbMeta<undefined, ColumnData>;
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
    setTip(picker, "Color of the row (kept in data.color of the column, in the metadata)");
    setTip(clear, "Remove the color");
  }

  const color = props.data?.color;
  row.style.background = color ? half(color) : "";
  picker.classList.toggle("unset", !color);
  // the input can't be empty: white stands for "no color", the rainbow (css) covers it
  const value = color ?? "#ffffff";
  if (picker.value !== value) picker.value = value;
  clear.hidden = !color;

  // the listeners are set on every call, so they always work with the current props
  // "input": every move in the picker, only a preview. "change": the picker is done, the color is kept
  picker.oninput = () => (row.style.background = half(picker.value));
  picker.onchange = () => props.onData({ ...props.data, color: picker.value });
  // no color: no data at all, instead of an empty object for every column
  clear.onclick = () => {
    const rest = { ...props.data };
    delete rest.color;
    props.onData(Object.keys(rest).length ? rest : undefined);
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

/**
 * Everything what is done with the element, in plain DOM. Returns the function undoing it.
 * show(): the documents which changed, to show them next to the diagram.
 */
function setup(
  diagram: DbDiagramElement<ColorTypes>,
  setStatus: (status: string) => void,
  show: (documents: Documents) => void,
) {
  diagram.renderRow = colorRow;
  diagram.css = CSS;

  // requests go one after another, so the files end up with what was emitted last
  let queue: Promise<unknown> = Promise.resolve();
  // a job resolves with what it did (../files.ts)
  const enqueue = (job: () => Promise<string>) => {
    queue = queue
      .then(job)
      .then((done) => setStatus(`${done} at ${new Date().toLocaleTimeString()}`))
      .catch((e: unknown) => setStatus(e instanceof Error ? e.message : String(e)));
  };

  enqueue(async () => {
    const { status, ...data } = await loadDocuments();
    diagram.schemas = data.schema;
    diagram.positions = data.positions;
    diagram.meta = data.meta;
    show(data);
    return status;
  });

  const off = [
    diagram.on("schemas", (schema) => {
      show({ schema });
      enqueue(() => saveDocument("schema", schema));
    }),
    diagram.on("positions", (positions) => {
      show({ positions });
      enqueue(() => saveDocument("positions", positions));
    }),
    // meta is typed: meta.tables.users?.columns?.email?.data?.color is string | undefined
    diagram.on("meta", (meta) => {
      show({ meta });
      enqueue(() => saveDocument("meta", meta));
    }),
  ];
  return () => off.forEach((unsubscribe) => unsubscribe());
}

export default function DemoColors() {
  const ref = useRef<DbDiagramElement>(null);
  const [status, setStatus] = useState("loading...");
  const [documents, setDocuments] = useState<Documents>({});

  useEffect(() => {
    // the tag in JSX is the element with the base types, here it is used with the types of this demo
    const diagram = ref.current as unknown as DbDiagramElement<ColorTypes>;
    return setup(diagram, setStatus, (changed) => setDocuments((all) => ({ ...all, ...changed })));
  }, []);

  return (
    <DemoPage howto={<HowToColors />}>
      <div className="demo-colors">
        <header>
          <span>
            Every row has a color picker: the color is kept in <code>meta.json</code> (<code>data.color</code> of the
            column) and painted as the background of the row at 50% of transparency.
          </span>
          <span className="app-status">{status}</span>
        </header>
        <Split panel={<JsonTabs documents={documents} />}>
          <db-diagram ref={ref} />
        </Split>
      </div>
    </DemoPage>
  );
}
