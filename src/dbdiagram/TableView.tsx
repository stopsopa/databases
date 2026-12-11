/**
 * <TableView /> - how one table is rendered in <DbDiagram />: the frame, the header (color, name, note, remove),
 * the rows and the footer. It is the default of the prop renderTable, the contract (props, what has to be kept)
 * is TableProps in ./types.ts. The rows come already rendered (props.rows, by renderRow, default ./RowView.tsx).
 *
 * To change how tables look, give <DbDiagram /> your own function instead. Two ways:
 *
 *   // 1. the default table + something of yours in its header (children land after the name)
 *   function OwnedTable(props: TableProps<Mine>) {
 *     return (
 *       <TableView<Mine> {...props}>
 *         <small onClick={() => props.onMeta({ owner: "me" })}>{props.meta?.owner ?? "nobody"}</small>
 *       </TableView>
 *     );
 *   }
 *
 *   // 2. a table of your own: keep {...props.root} on the outermost element, the heights of the header and of
 *   //    rows (./layout.ts), and render {props.rows}
 *
 *   <DbDiagram<Mine> renderTable={OwnedTable} ... />
 *
 * <TableView<Mine> ...>: the type parameter has to be written, TypeScript can't work it out from the props.
 *
 * The function is rendered as a React component (hooks are fine in it), so define it outside of the component
 * which renders <DbDiagram />. `meta` / onMeta() is the metadata of the table, typed by the type parameter of
 * the diagram.
 */

import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties } from "react";
import Icon from "./icons.tsx";
import { Editable, NoteButton, Tip } from "./parts.tsx";
import { hint, TIPS } from "./tips.ts";
import type { DiagramTypes, TableProps } from "./types.ts";

// <input type="color"> takes only #rrggbb, a color of a table can be any css color
const toHex = (color: string | undefined) => {
  if (color && /^#[0-9a-f]{6}$/i.test(color)) return color;
  if (color && /^#[0-9a-f]{3}$/i.test(color)) return `#${[...color.slice(1)].map((c) => c + c).join("")}`;
  return "#2f6fed";
};

export default function TableView<T extends DiagramTypes = DiagramTypes>(props: TableProps<T>) {
  const { table, note, tid, palette, root, onColor } = props;
  // prefix of ids of the tooltips only this table has: comment, colors, note
  const own = useId();

  const [picking, setPicking] = useState(false);
  // the color while it is being chosen in the picker of the browser, the schema gets it when the picker is done
  const [preview, setPreview] = useState<string | null>(null);
  const colorRef = useRef<HTMLSpanElement>(null);
  const wheelRef = useRef<HTMLInputElement>(null);

  // pressing anywhere else closes the palette
  useEffect(() => {
    if (!picking) return;
    const close = (e: PointerEvent) => {
      if (!(e.target instanceof Node && colorRef.current?.contains(e.target))) setPicking(false);
    };
    window.addEventListener("pointerdown", close, true);
    return () => window.removeEventListener("pointerdown", close, true);
  }, [picking]);

  // "change" of the DOM (not of React, which is "input"): fired once, when the picker of the browser is done
  useEffect(() => {
    const wheel = wheelRef.current;
    if (!wheel) return;
    const commit = () => {
      setPreview(null);
      onColor(wheel.value);
    };
    wheel.addEventListener("change", commit);
    return () => wheel.removeEventListener("change", commit);
  });

  const color = preview ?? table.color;

  const pick = (next: string | undefined) => {
    setPicking(false);
    if (next !== table.color) onColor(next);
  };

  return (
    <div {...root} style={{ ...root.style, "--dbd-table-color": color } as CSSProperties}>
      <div className="dbd-header" {...(table.comment ? hint(`${own}comment`) : {})}>
        <span className="dbd-color" ref={colorRef}>
          <button
            type="button"
            className="dbd-color-dot"
            aria-label={TIPS.color}
            interestfor={`${tid}color`}
            onClick={() => setPicking((v) => !v)}
          />
          {picking && (
            <div className="dbd-colors">
              <button
                type="button"
                className={`dbd-swatch dbd-swatch-none${table.color ? "" : " dbd-on"}`}
                aria-label={TIPS.colorNone}
                interestfor={`${tid}colorNone`}
                onClick={() => pick(undefined)}
              />
              {palette.map((c, i) => (
                <button
                  key={c}
                  type="button"
                  className={`dbd-swatch${c === table.color ? " dbd-on" : ""}`}
                  style={{ background: c }}
                  aria-label={c}
                  interestfor={`${own}color${i}`}
                  onClick={() => pick(c)}
                />
              ))}
              {palette.map((c, i) => (
                <Tip key={c} id={`${own}color${i}`}>
                  {c}
                </Tip>
              ))}
              <label className="dbd-swatch dbd-swatch-wheel" {...hint(`${tid}colorAny`)}>
                <input ref={wheelRef} type="color" value={toHex(color)} onChange={(e) => setPreview(e.target.value)} />
              </label>
            </div>
          )}
        </span>
        <Editable className="dbd-table-name" value={table.name} tip={`${tid}edit`} onCommit={props.onRename} />
        {props.children}
        <NoteButton note={note} id={`${own}note`} tid={tid} onClick={props.onNote} />
        <button
          type="button"
          className="dbd-icon"
          aria-label={TIPS.removeTable}
          interestfor={`${tid}removeTable`}
          onClick={props.onRemove}
        >
          <Icon name="close" />
        </button>
        {table.comment && (
          <Tip id={`${own}comment`} where="top-left">
            {table.comment}
          </Tip>
        )}
      </div>

      {props.rows}

      <div className="dbd-footer">
        <button type="button" onClick={props.onAddColumn}>
          <Icon name="plus" />
          column
        </button>
      </div>
    </div>
  );
}
