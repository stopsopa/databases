// importing it registers <db-diagram>
import { defaultRenderRow, h, rowExtra, setTip } from "./wc/index.ts";
import type { DbDiagramElement, DbNotes, DbPositions, DbSchema, RowRenderer } from "./wc/index.ts";

// ---- the extended type

// what this application keeps with every column. The diagram never reads it: it carries `meta` through every
// change, undo, save and load, and gives it to the function rendering the row
type ColumnMeta = { color?: string };

// The type parameter of the element: the standard documents, with the metadata of a column being ours
// (DbSchema<metadata of a table, metadata of a column>, tables have none here)
type ColorTypes = {
  schema: DbSchema<undefined, ColumnMeta>;
  positions: DbPositions;
  notes: DbNotes;
};

// ---- the custom row: the default one + a color picker and a button removing the color

// the color at 50% of transparency
const half = (color: string) => `color-mix(in srgb, ${color} 50%, transparent)`;

// Called on every change with the same element of the row: the additions are created once, then only updated.
// props.meta and props.onMeta() are typed by ColorTypes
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

  // set on every call, so they always work with the current props
  // "input": every move in the picker, only a preview. "change": the picker is done, the color is kept
  picker.oninput = () => (row.style.background = half(picker.value));
  // onMeta() puts the value in the schema and fires the "schemas" event
  picker.onchange = () => props.onMeta({ ...props.meta, color: picker.value });
  // no color: no metadata at all, instead of an empty object in every column
  clear.onclick = () => {
    const rest = { ...props.meta };
    delete rest.color;
    props.onMeta(Object.keys(rest).length ? rest : undefined);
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
        // a colored column: this is all the diagram itself knows about it
        { name: "email", type: "varchar(255)", unique: true, meta: { color: "#ff8800" } },
      ],
    },
  ],
  relations: [],
};

diagram.schemas = stored("schemas") ?? starter;
diagram.positions = stored("positions");
diagram.notes = stored("notes");

// out: events. on() is addEventListener() with types: schema.tables[0].columns[0].meta?.color is string | undefined
diagram.on("schemas", (schema) => localStorage.setItem("db-diagram-schemas", JSON.stringify(schema)));
diagram.on("positions", (positions) => localStorage.setItem("db-diagram-positions", JSON.stringify(positions)));
diagram.on("notes", (notes) => localStorage.setItem("db-diagram-notes", JSON.stringify(notes)));
