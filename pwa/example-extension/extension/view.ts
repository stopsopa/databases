// How this project draws the diagram. The app loads what this file exports, all optional:
//
//   renderRow     (props, row) => void       draws one row (a column of a table)
//   renderTable   (props, table) => void     draws one table
//   renderNote    (note, box) => void        fills the tooltip of a note
//   css           string                     css of the diagram, added after theme.css
//
// Here, kept small on purpose, to show the way: a mark "PII" (personal data) of a column.
//
//   - it is a button in the row, after what the row has by default. A click turns it on and off;
//   - it is kept in `extra.pii` of the column, in schema.json (types.ts says what `extra` is);
//   - theme.css gives it its look.
//
// The steps are the same for anything else: (1) the default row, (2) your elements, created once in the place
// the row has for additions, (3) on every call their look and what they do, from the props.
//
// `defaultRenderRow` is the row as the app draws it in every project, with the color of a row and notes in
// markdown: calling it keeps all of that.
import { defaultRenderRow, h, rowExtra, setTip } from "db-diagram";
import type { RowRenderer } from "db-diagram";
import type { Types } from "./types.ts";

// by the place for additions of the default row: a row built again gets its mark again
const marks = new WeakMap<HTMLElement, HTMLButtonElement>();

// Called on every change with the same element of the row: the mark is created once, then only updated.
// props.extra and props.onExtra() are typed by Types
export const renderRow: RowRenderer<Types> = (props, row) => {
  defaultRenderRow(props, row);
  const extra = rowExtra(row); // the place the default row has for additions
  if (!extra) return;

  let mark = marks.get(extra);
  if (!mark) {
    mark = h("button", { type: "button", class: "pii" }, "PII");
    extra.append(mark);
    marks.set(extra, mark);
  }

  const on = props.extra?.pii === true;
  mark.classList.toggle("on", on);
  setTip(mark, on ? "Personal data. Click to remove the mark" : "Mark as personal data");
  mark.onclick = () => {
    // not set: no key at all, and no `extra` at all when nothing is left in it
    const rest = { ...props.extra };
    if (on) delete rest.pii;
    else rest.pii = true;
    // onExtra() puts the value in the schema: the app then saves schema.json (or marks it as not saved)
    props.onExtra(Object.keys(rest).length ? rest : undefined);
  };
};
