// How this project draws the diagram. The app loads what this file exports, all optional:
//
//   renderRow     (props, row) => void       draws one row (a column of a table)
//   renderTable   (props, table) => void     draws one table
//   renderNote    (note, box) => void        fills the tooltip of a note
//   css           string                     css of the diagram, added after theme.css
//
// Here: colors, picked from ONE palette of the project, so a color used once is one click away everywhere:
//
//   a row     the default row + a button opening the palette. The color is kept in `data.color` of the column
//             (meta.json) and shown as the background of the row. The button is not in the row: theme.css puts
//             it in the menu shown next to a hovered row, after "write a note"
//   a table   the default table: the dot of its header already opens a palette of the colors of the tables
//             (kept in `color` of the table, schema.json). Here it is given the colors of the rows too
//
// The palette: no color, every color used in the project (by a header of a table or by a row), any other color.
import { defaultRenderRow, defaultRenderTable, h, rowExtra, setTip } from "db-diagram";
import type { DbDiagramElement, RowProps, RowRenderer, TableRenderer } from "db-diagram";
import type { Types } from "./types.ts";

// the color at 50% of transparency
const half = (color: string) => `color-mix(in srgb, ${color} 50%, transparent)`;

// <input type="color"> takes only #rrggbb
const toHex = (color: string | undefined) => (color && /^#[0-9a-f]{6}$/i.test(color) ? color : "#2f6fed");

const unique = (colors: string[]) => [...new Set(colors.map((color) => color.toLowerCase()))];

// Every color used in the project: by the headers of the tables (schema) and by the rows (metadata).
// Read from the diagram the element is in, so it is always what the documents say now
function projectColors(inside: Element): string[] {
  const root = inside.getRootNode();
  if (!(root instanceof ShadowRoot)) return [];
  const diagram = root.host as DbDiagramElement<Types>;
  const colors: string[] = [];
  for (const table of diagram.schemas?.tables ?? []) {
    if (table.color) colors.push(table.color);
  }
  for (const table of Object.values(diagram.meta?.tables ?? {})) {
    for (const column of Object.values(table?.columns ?? {})) {
      if (column?.data?.color) colors.push(column.data.color);
    }
  }
  return unique(colors);
}

// ---- a table: the default one, its palette extended with the colors of the rows

export const renderTable: TableRenderer<Types> = (props, table) => {
  defaultRenderTable({ ...props, palette: unique([...props.palette, ...projectColors(table)]) }, table);
};

// ---- a row: the default one + the button of its color and the palette it opens

type Parts = {
  // the props of the last call: listeners are added once and read what is current from here
  props: RowProps<Types>;
  row: HTMLElement;
  holder: HTMLElement;
  button: HTMLButtonElement;
  palette: HTMLElement | null;
  // the color while it is being chosen in the picker of the browser, the metadata gets it when the picker is done
  preview: string | null;
};

// by the place for additions of the default row: a row built again gets its parts again
const built = new WeakMap<HTMLElement, Parts>();

function paint(parts: Parts) {
  const color = parts.preview ?? parts.props.data?.color;
  parts.row.style.background = color ? half(color) : "";
  if (color) parts.button.style.setProperty("--row-color", color);
  else parts.button.style.removeProperty("--row-color");
}

// no color: no data at all, instead of an empty object for every column
function setColor(parts: Parts, color: string | undefined) {
  if (color === parts.props.data?.color) return;
  const rest = { ...parts.props.data };
  if (color) rest.color = color;
  else delete rest.color;
  // onData() puts the value in the metadata: the app then saves meta.json (or marks it as not saved)
  parts.props.onData(Object.keys(rest).length ? rest : undefined);
}

function build(row: HTMLElement, extra: HTMLElement, props: RowProps<Types>): Parts {
  const button = h("button", { type: "button", class: "color-button", "aria-label": "Color of the row" });
  // theme.css keeps the button (and the palette) shown while the holder has the class "open": the mouse leaves
  // the row for the picker of the browser, and what is hidden would close it
  const holder = h("span", { class: "color-holder" }, button);
  const parts: Parts = { props, row, holder, button, palette: null, preview: null };
  setTip(button, "Color of the row");

  let root: Node | null = null;

  const close = () => {
    parts.palette?.remove();
    parts.palette = null;
    parts.preview = null;
    holder.classList.remove("open");
    root?.removeEventListener("pointerdown", outside, true);
    paint(parts);
  };

  // pressing anywhere else closes the palette
  const outside = (e: Event) => {
    if (!(e.target instanceof Node && holder.contains(e.target))) close();
  };

  const swatch = (color: string | undefined, tip: string) => {
    const on = color === parts.props.data?.color?.toLowerCase();
    // the classes of the palette of a table (db-diagram.css): the same look
    const one = h("button", {
      type: "button",
      class: `dbd-swatch${color ? "" : " dbd-swatch-none"}${on ? " dbd-on" : ""}`,
      style: color && `background: ${color}`,
      "aria-label": tip,
      onclick: () => {
        close();
        setColor(parts, color);
      },
    });
    setTip(one, tip);
    return one;
  };

  const open = () => {
    const wheel = h("input", { type: "color" });
    wheel.value = toHex(parts.props.data?.color);
    // "input": every move in the picker, only a preview. "change": the picker is done, the color is kept
    wheel.addEventListener("input", () => {
      parts.preview = wheel.value;
      paint(parts);
    });
    wheel.addEventListener("change", () => {
      const color = wheel.value;
      close();
      setColor(parts, color);
    });
    const any = h("label", { class: "dbd-swatch dbd-swatch-wheel" }, wheel);
    setTip(any, "Any color");

    parts.palette = h(
      "div",
      { class: "dbd-colors" },
      swatch(undefined, "No color"),
      ...projectColors(row).map((color) => swatch(color, color)),
      any,
    );
    holder.append(parts.palette);
    holder.classList.add("open");
    root = row.getRootNode();
    root.addEventListener("pointerdown", outside, true);
  };

  button.addEventListener("click", () => (parts.palette ? close() : open()));

  extra.append(holder);
  built.set(extra, parts);
  return parts;
}

// Called on every change with the same element of the row: the additions are created once, then only updated.
// props.data and props.onData() are typed by Types
export const renderRow: RowRenderer<Types> = (props, row) => {
  defaultRenderRow(props, row);
  const extra = rowExtra(row); // the place the default row has for additions
  if (!extra) return;

  const parts = built.get(extra) ?? build(row, extra, props);
  parts.props = props;
  paint(parts);
};
