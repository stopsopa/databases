/**
 * The types <db-diagram> (./db-diagram.ts) is generic over, and the props of the two functions which render
 * a table and a row. Only types here, nothing at runtime.
 *
 * The element takes ONE type parameter describing its three documents:
 *
 *   type DiagramTypes = { schema: DbSchema; positions: DbPositions; meta: DbMeta };   // the base form
 *
 * Give your own to say what the application keeps with tables and columns. There are two places for it
 * (./schema.ts), use any or both:
 *
 *   `extra` of a table / a column in the SCHEMA      for what belongs to the structure, saved in schema.json
 *   `data` of a table / a column in the METADATA     for everything else, saved in meta.json next to the notes
 *
 *   type Mine = {
 *     schema: DbSchema<{ owner: string }, { pii?: boolean }>;   // extra of a table, extra of a column
 *     positions: DbPositions;
 *     meta: DbMeta<undefined, { color?: string }>;              // data of a table, data of a column
 *   };
 *
 *   const diagram = document.querySelector<DbDiagramElement<Mine>>("db-diagram")!;
 *   diagram.on("schemas", (schema) => schema.tables[0].extra?.owner);     // typed: string | undefined
 *   diagram.on("meta", (meta) => meta.tables.users?.columns?.email?.data?.color);
 *   diagram.renderRow = (props, row) => {
 *     ... props.extra?.pii ... props.onExtra({ pii: true }) ...           // the schema
 *     ... props.data?.color ... props.onData({ color: "#f80" }) ...       // the metadata
 *   };
 *
 * Both are always optional: tables and columns created in the UI have none until onExtra() / onData() gives it.
 * The types are a promise of the caller: at runtime the documents are validated against the base spec only,
 * what is inside of `extra` and `data` is not checked.
 */

import type { DbMeta, DbPositions, DbSchema, Note, Point } from "./schema.ts";

export type DiagramTypes = {
  schema: DbSchema;
  positions: DbPositions;
  meta: DbMeta;
};

// the types of a table, of a column, and of what the application keeps with them, as the given documents
// define them
export type TableOf<T extends DiagramTypes> = T["schema"]["tables"][number];
export type ColumnOf<T extends DiagramTypes> = TableOf<T>["columns"][number];
// `extra` in the schema
export type TableExtraOf<T extends DiagramTypes> = TableOf<T>["extra"];
export type ColumnExtraOf<T extends DiagramTypes> = ColumnOf<T>["extra"];
// `data` in the metadata
type MetaOf<T extends DiagramTypes> = NonNullable<T["meta"]["tables"][string]>;
export type TableDataOf<T extends DiagramTypes> = MetaOf<T>["data"];
export type ColumnDataOf<T extends DiagramTypes> = NonNullable<MetaOf<T>["columns"]>[string]["data"];

/**
 * What the function rendering one row (one column of a table) gets. See RowRenderer.
 */
export type RowProps<T extends DiagramTypes = DiagramTypes> = {
  table: TableOf<T>;
  column: ColumnOf<T>;
  // position of the column in the table
  index: number;
  // column.extra: what the application keeps with the column in the schema
  extra: ColumnExtraOf<T>;
  // the metadata of the column (the third document): its note, and what the application keeps there
  note: Note | undefined;
  data: ColumnDataOf<T>;
  // true while this column is being dragged to another place in the table
  sorting: boolean;

  // Changes. Each is one operation of the diagram: validated, undoable, emitted as the "schemas" event.
  // keys set to undefined are removed from the column
  onUpdate: (patch: Partial<ColumnOf<T>>) => void;
  // undefined removes it
  onExtra: (extra: ColumnExtraOf<T>) => void;
  onRemove: () => void;
  // Changes of the metadata: undoable too, emitted as the "meta" event.
  // undefined removes the data
  onData: (data: ColumnDataOf<T>) => void;
  // No argument: opens the dialog of the note. With one: sets the note without the dialog (null removes it),
  // for a renderer which writes notes in a dialog of its own. Undoable, emitted as the "meta" event
  onNote: (note?: Note | null) => void;
  // for "pointerdown" of the handles: start drawing a relation from this column / dragging it up or down
  onStartLink: (e: PointerEvent) => void;
  onStartSort: (e: PointerEvent) => void;
};

/**
 * What the function rendering one table gets. See TableRenderer.
 */
export type TableProps<T extends DiagramTypes = DiagramTypes> = {
  table: TableOf<T>;
  // table.extra: what the application keeps with the table in the schema
  extra: TableExtraOf<T>;
  // the metadata of the table itself: its note, and what the application keeps there
  note: Note | undefined;
  data: TableDataOf<T>;
  // top left corner on the canvas
  at: Point;
  // true while the table is being dragged
  dragging: boolean;
  // colors used by tables of the schema, offered when picking one
  palette: string[];
  // The element holding the rows, already rendered with renderRow. It has to end up somewhere inside of the
  // table, as it is. The same element on every call.
  rows: HTMLElement;

  onRename: (name: string) => void;
  // undefined: back to the default color
  onColor: (color: string | undefined) => void;
  // undefined removes it
  onExtra: (extra: TableExtraOf<T>) => void;
  onRemove: () => void;
  onAddColumn: () => void;
  // undefined removes the data
  onData: (data: TableDataOf<T>) => void;
  // the same as for a row: no argument opens the dialog, a note (or null) sets it
  onNote: (note?: Note | null) => void;
};

/**
 * The function rendering one row: the property renderRow of <db-diagram>, the default is defaultRenderRow
 * (./row.ts).
 *
 * `row` is the element of the row. The diagram creates it, keeps it for as long as the column exists and owns
 * its attributes (class, data-*, part): the function only fills it. It is called every time anything changes,
 * always with the same element for the same column, so it has to cope with the element already being filled:
 * build the content when the element is empty, update it otherwise (or simply build it again every time:
 * shorter, but an input of the row loses the focus on every change).
 * Keep the height of the row (css): lines of relations are calculated from it, not measured.
 *
 *   // the default row + something of yours in it
 *   diagram.renderRow = (props, row) => {
 *     defaultRenderRow(props, row);
 *     const extra = rowExtra(row);                       // the place for additions, in the default row
 *     let star = extra.querySelector("button");
 *     if (!star) {
 *       star = extra.appendChild(document.createElement("button"));
 *       star.textContent = "★";
 *     }
 *     star.onclick = () => props.onExtra({ ...props.extra, starred: !props.extra?.starred });
 *     star.classList.toggle("on", props.extra?.starred === true);
 *   };
 */
export type RowRenderer<T extends DiagramTypes = DiagramTypes> = (props: RowProps<T>, row: HTMLElement) => void;

/**
 * The function rendering one table: the property renderTable of <db-diagram>, the default is
 * defaultRenderTable (./table.ts). The same rules as RowRenderer: `table` is the element of the table, created
 * and positioned by the diagram, the function fills it and is called again on every change.
 * props.rows (an element) has to be placed inside. Keep the height of what is above the rows (css).
 */
export type TableRenderer<T extends DiagramTypes = DiagramTypes> = (props: TableProps<T>, table: HTMLElement) => void;

// fills the tooltip of a note: the property renderNote of <db-diagram>, the default is defaultRenderNote
export type NoteRenderer = (note: Note, box: HTMLElement) => void;

// detail of the three events of <db-diagram>, by the name of the event
export type DiagramEvents<T extends DiagramTypes = DiagramTypes> = {
  schemas: T["schema"];
  positions: T["positions"];
  meta: T["meta"];
};
