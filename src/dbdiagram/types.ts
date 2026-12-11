/**
 * The types <DbDiagram /> is generic over, and the props of the two functions which render a table and a row.
 *
 * The component takes ONE type parameter describing its three documents:
 *
 *   type DiagramTypes = { schema: DbSchema; positions: DbPositions; notes: DbNotes };   // the base form
 *
 * Give your own to say what the metadata of tables and columns is (Table.meta, Column.meta of ./schema.ts):
 *
 *   type TableMeta = { owner: string };
 *   type ColumnMeta = { pii?: boolean };
 *
 *   type Mine = {
 *     schema: DbSchema<TableMeta, ColumnMeta>;
 *     positions: DbPositions;
 *     notes: DbNotes;
 *   };
 *
 *   <DbDiagram<Mine>
 *     schemas={schema}
 *     onSchemas={(next) => next.tables[0].meta?.owner}    // typed: string | undefined
 *     renderRow={MyRow}                                   // (props: RowProps<Mine>) => ...
 *     renderTable={MyTable}                               // (props: TableProps<Mine>) => ...
 *   />
 *
 * Everything else follows from it: the events, the props of renderRow / renderTable, `meta` and onMeta() in them.
 * Each of the three members only has to be assignable to its base type, so they can be narrowed further.
 *
 * `meta` is always optional (`meta?:`): tables and columns created in the UI don't have one until onMeta() gives it.
 * The types are a promise of the caller: at runtime the component validates the documents against the base
 * spec only, what is inside of `meta` is not checked.
 *
 * Only types here, nothing at runtime.
 */

import type { CSSProperties, PointerEvent, ReactNode } from "react";
import type { DbNotes, DbPositions, DbSchema, Note, Point } from "./schema.ts";

export type DiagramTypes = {
  schema: DbSchema;
  positions: DbPositions;
  notes: DbNotes;
};

// the types of a table, of a column and of their metadata, as the given documents define them
export type TableOf<T extends DiagramTypes> = T["schema"]["tables"][number];
export type ColumnOf<T extends DiagramTypes> = TableOf<T>["columns"][number];
export type TableMetaOf<T extends DiagramTypes> = TableOf<T>["meta"];
export type ColumnMetaOf<T extends DiagramTypes> = ColumnOf<T>["meta"];

/**
 * Props of the function rendering one row (one column of a table): the prop renderRow of <DbDiagram />,
 * the default is ./RowView.tsx.
 *
 * What a custom one has to keep, the diagram relies on it:
 *   - {...root} on its outermost element: by these attributes the diagram finds the row a relation is dropped on
 *   - the height of the row (ROW_H of ./layout.ts, the css class of `root` sets it): lines of relations are
 *     calculated from it, not measured
 */
export type RowProps<T extends DiagramTypes = DiagramTypes> = {
  table: TableOf<T>;
  column: ColumnOf<T>;
  // position of the column in the table
  index: number;
  // column.meta
  meta: ColumnMetaOf<T>;
  // the note of the column (the third document)
  note: Note | undefined;
  // true while this column is being dragged to another place in the table
  sorting: boolean;
  // prefix of ids of the shared tooltips: `${tid}${key}` with a key of TIPS (./tips.ts)
  tid: string;
  // to spread on the outermost element
  root: { className: string; "data-dbd-table": string; "data-dbd-column": string };
  // whatever the caller wants to add to the row, the default row puts it before the pencil of the note
  children?: ReactNode;

  // Changes. Each is one operation of the diagram: validated, undoable, emitted through onSchemas.
  // keys set to undefined are removed from the column
  onUpdate: (patch: Partial<ColumnOf<T>>) => void;
  // undefined removes the metadata
  onMeta: (meta: ColumnMetaOf<T>) => void;
  onRemove: () => void;
  // opens the dialog of the note
  onNote: () => void;
  // for onPointerDown of the handles: start drawing a relation from this column / dragging it up or down
  onStartLink: (e: PointerEvent) => void;
  onStartSort: (e: PointerEvent) => void;
};

/**
 * Props of the function rendering one table: the prop renderTable of <DbDiagram />, the default is
 * ./TableView.tsx.
 *
 * What a custom one has to keep:
 *   - {...root} on its outermost element: position, stacking, the handler which drags the table, and the attribute
 *     the diagram measures the width by
 *   - the heights of what is above the rows (BORDER + HEADER_H of ./layout.ts) and of each row
 *   - {rows} rendered as they are, one under another
 */
export type TableProps<T extends DiagramTypes = DiagramTypes> = {
  table: TableOf<T>;
  // table.meta
  meta: TableMetaOf<T>;
  // the note of the table itself
  note: Note | undefined;
  // top left corner on the canvas (already in root.style)
  at: Point;
  // true while the table is being dragged
  dragging: boolean;
  // colors used by tables of the schema, offered when picking one
  palette: string[];
  // prefix of ids of the shared tooltips, see RowProps
  tid: string;
  // to spread on the outermost element
  root: {
    className: string;
    style: CSSProperties;
    "data-dbd-box": string;
    onPointerDown: (e: PointerEvent) => void;
  };
  // the rows, already rendered with renderRow
  rows: ReactNode;
  // whatever the caller wants to add to the header, the default table puts it after the name
  children?: ReactNode;

  onRename: (name: string) => void;
  // undefined: back to the default color
  onColor: (color: string | undefined) => void;
  // undefined removes the metadata
  onMeta: (meta: TableMetaOf<T>) => void;
  onRemove: () => void;
  onAddColumn: () => void;
  onNote: () => void;
};
