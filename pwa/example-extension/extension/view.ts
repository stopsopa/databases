// How this project draws the diagram. The app loads what this file exports, all optional:
//
//   renderRow     (props, row) => void       draws one row (a column of a table)
//   renderTable   (props, table) => void     draws one table
//   renderNote    (note, box) => void        fills the tooltip of a note
//   css           string                     css of the diagram, added after theme.css
//
// Here: the default row + a color picker. The color is kept in `data.color` of the column (meta.json) and
// shown as the background of the row. The picker and the button removing the color are not in the row: theme.css
// puts them in the menu shown next to a hovered row, after "write a note".
import { defaultRenderRow, h, rowExtra, setTip } from "db-diagram";
import type { RowRenderer } from "db-diagram";
import type { Types } from "./types.ts";

// the color at 50% of transparency
const half = (color: string) => `color-mix(in srgb, ${color} 50%, transparent)`;

// Called on every change with the same element of the row: the additions are created once, then only updated.
// props.data and props.onData() are typed by Types
export const renderRow: RowRenderer<Types> = (props, row) => {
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
    setTip(picker, "Color of the row (kept in data.color of the column, in meta.json)");
    setTip(clear, "Remove the color");
  }

  const color = props.data?.color;
  row.style.background = color ? half(color) : "";
  picker.classList.toggle("unset", !color);
  // the input can't be empty: white stands for "no color", the rainbow (theme.css) covers it
  const value = color ?? "#ffffff";
  if (picker.value !== value) picker.value = value;
  clear.hidden = !color;

  const input = picker;
  // "input": every move in the picker, only a preview. "change": the picker is done, the color is kept
  input.oninput = () => (row.style.background = half(input.value));
  // onData() puts the value in the metadata: the app then saves meta.json (or marks it as not saved)
  input.onchange = () => {
    props.onData({ ...props.data, color: input.value });
    // the picker stays in the menu for as long as it has the focus (theme.css): done, so it can go
    input.blur();
  };
  // no color: no data at all, instead of an empty object for every column
  clear.onclick = () => {
    const rest = { ...props.data };
    delete rest.color;
    props.onData(Object.keys(rest).length ? rest : undefined);
  };
};
