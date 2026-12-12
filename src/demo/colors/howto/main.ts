// importing it registers <db-diagram>
import { defaultRenderRow, h, rowExtra, setTip } from "./wc/index.ts";
import type { DbDiagramElement, DbMeta, DbPositions, DbSchema, RowRenderer } from "./wc/index.ts";

// ---- the extended type

// what this application keeps with every column, in the metadata document (the third one, next to the notes).
// The diagram never reads it: it carries `data` through every change, renaming, undo, save and load, and gives
// it to the function rendering the row
type ColumnData = { color?: string };

// The type parameter of the element: the standard documents, with `data` of a column being ours
// (DbMeta<data of a table, data of a column>, tables have none here). The schema stays the standard one
type ColorTypes = {
  schema: DbSchema;
  positions: DbPositions;
  meta: DbMeta<undefined, ColumnData>;
};

// ---- the custom row: the default one + a color picker and a button removing the color

// the color at 50% of transparency
const half = (color: string) => `color-mix(in srgb, ${color} 50%, transparent)`;

// Called on every change with the same element of the row: the additions are created once, then only updated.
// props.data and props.onData() are typed by ColorTypes
const colorRow: RowRenderer<ColorTypes> = (props, row) => {
  defaultRenderRow(props, row);
  const extra = rowExtra(row); // the place the default row has for additions
  if (!extra) return;

  let picker = extra.querySelector<HTMLInputElement>("input");
  let clear = extra.querySelector<HTMLButtonElement>("button");
  if (!picker || !clear) {
    picker = extra.appendChild(h("input", { type: "color", class: "color-picker", "aria-label": "Color of the row" }));
    clear = extra.appendChild(
      h("button", { type: "button", class: "color-clear", "aria-label": "Remove the color" }, "×"),
    );
    // the tooltips of the diagram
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

  // set on every call, so they always work with the current props
  // "input": every move in the picker, only a preview. "change": the picker is done, the color is kept
  picker.oninput = () => (row.style.background = half(picker.value));
  // onData() puts the value in the metadata and fires the "meta" event
  picker.onchange = () => props.onData({ ...props.data, color: picker.value });
  // no color: no data at all, instead of an empty object for every column
  clear.onclick = () => {
    const rest = { ...props.data };
    delete rest.color;
    props.onData(Object.keys(rest).length ? rest : undefined);
  };
};

// the diagram is a shadow root, the css of the page doesn't reach the rows: it goes in through the property `css`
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
  .color-clear { padding: 0 2px; border: 0; background: none; color: var(--dbd-text); font-size: 14px; line-height: 1; }
`;

// ---- the element

const diagram = document.querySelector<DbDiagramElement<ColorTypes>>("db-diagram")!;

diagram.renderRow = colorRow;
diagram.css = CSS;

// in: properties, objects (what JSON.parse() returns). Here the documents are kept in localStorage,
// a real page would fetch() them from its server
const stored = (name: string) => JSON.parse(localStorage.getItem(`db-diagram-${name}`) ?? "null") ?? undefined;

const starter: ColorTypes["schema"] = {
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

diagram.schemas = stored("schemas") ?? starter;
diagram.positions = stored("positions");
// a colored column: this is all the diagram itself knows about it
const starterMeta: ColorTypes["meta"] = {
  version: 1,
  tables: { users: { columns: { email: { data: { color: "#ff8800" } } } } },
};

diagram.meta = stored("meta") ?? starterMeta;

// out: events. on() is addEventListener() with types: meta.tables.users?.columns?.email?.data?.color is
// string | undefined
diagram.on("schemas", (schema) => localStorage.setItem("db-diagram-schemas", JSON.stringify(schema)));
diagram.on("positions", (positions) => localStorage.setItem("db-diagram-positions", JSON.stringify(positions)));
diagram.on("meta", (meta) => localStorage.setItem("db-diagram-meta", JSON.stringify(meta)));
