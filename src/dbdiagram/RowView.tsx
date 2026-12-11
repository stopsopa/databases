/**
 * <RowView /> - how one row of a table (one column of the database) is rendered in <DbDiagram />.
 * It is the default of the prop renderRow, the contract (props, what has to be kept) is RowProps in ./types.ts.
 *
 * To change how rows look, give <DbDiagram /> your own function instead. Two ways:
 *
 *   // 1. the default row + something of yours inside of it (children land before the pencil of the note)
 *   function StarRow(props: RowProps<Mine>) {
 *     return (
 *       <RowView<Mine> {...props}>
 *         <button onClick={() => props.onMeta({ ...props.meta, starred: !props.meta?.starred })}>★</button>
 *       </RowView>
 *     );
 *   }
 *
 *   // 2. a row of your own: keep {...props.root} on the outermost element and the height of the row
 *   function PlainRow(props: RowProps<Mine>) {
 *     return <div {...props.root}>{props.column.name}</div>;
 *   }
 *
 *   <DbDiagram<Mine> renderRow={StarRow} ... />
 *
 * <RowView<Mine> ...>: the type parameter has to be written, TypeScript can't work it out from the props.
 *
 * The function is rendered as a React component (hooks are fine in it), so define it outside of the component
 * which renders <DbDiagram />: a new function on every render would remount all rows every time.
 * `meta` / onMeta() is the metadata of the column, typed by the type parameter of the diagram.
 */

import { useId } from "react";
import { formatDefault, parseDefault } from "./edit.ts";
import Icon from "./icons.tsx";
import { Editable, NoteButton, Tip } from "./parts.tsx";
import { hint, TIPS } from "./tips.ts";
import type { DiagramTypes, RowProps } from "./types.ts";

export default function RowView<T extends DiagramTypes = DiagramTypes>(props: RowProps<T>) {
  const { column, note, tid, root, onUpdate } = props;
  // prefix of ids of the tooltips only this row has: its comment, its note
  const own = useId();

  // Partial<ColumnOf<T>> of the props is what a custom row gets typed. Here only keys of the base Column are set
  const update = onUpdate as RowProps["onUpdate"];

  return (
    <div {...root} {...(column.comment ? hint(`${own}comment`) : {})}>
      {column.comment && (
        <Tip id={`${own}comment`} where="left">
          {column.comment}
        </Tip>
      )}
      <span className="dbd-grip" {...hint(`${tid}grip`)} onPointerDown={props.onStartSort}>
        ⋮⋮
      </span>
      <button
        type="button"
        className={`dbd-flag${column.primaryKey ? " dbd-on" : ""}`}
        interestfor={`${tid}pk`}
        onClick={() => update({ primaryKey: column.primaryKey ? undefined : true })}
      >
        PK
      </button>
      <Editable
        className="dbd-column-name"
        value={column.name}
        tip={`${tid}edit`}
        onCommit={(name) => update({ name })}
      />
      <Editable
        className="dbd-column-type"
        value={column.type}
        tip={`${tid}edit`}
        onCommit={(type) => update({ type })}
      />
      <Editable
        className={`dbd-column-default${column.default === undefined ? " dbd-unset" : ""}`}
        value={formatDefault(column.default)}
        prefix="= "
        allowEmpty
        tip={`${tid}default`}
        onCommit={(text) => update({ default: text === "" ? undefined : parseDefault(text) })}
      />
      <button
        type="button"
        className={`dbd-flag${column.nullable ? " dbd-on" : ""}`}
        interestfor={`${tid}${column.nullable ? "nullable" : "notNull"}`}
        onClick={() => update({ nullable: column.nullable ? undefined : true })}
      >
        N
      </button>
      {props.children}
      <NoteButton note={note} id={`${own}note`} tid={tid} onClick={props.onNote} />
      <button
        type="button"
        className="dbd-icon"
        aria-label={TIPS.removeColumn}
        interestfor={`${tid}removeColumn`}
        onClick={props.onRemove}
      >
        <Icon name="close" />
      </button>
      <span className="dbd-handle" {...hint(`${tid}link`)} onPointerDown={props.onStartLink} />
    </div>
  );
}
