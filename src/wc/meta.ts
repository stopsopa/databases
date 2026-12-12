/**
 * Everything about the third JSON document of <db-diagram>, DbMeta (spec: ./schema.ts): the metadata of every
 * table and of every column. One entry for each, with two keys, both optional:
 *
 *   note    { type, note }: the note written in the diagram (the pencil). The one use of the metadata the
 *           component implements itself
 *   data    anything the application wants to keep with the table / column, any JSON value. The component
 *           never reads it: it carries it along and gives it to the functions rendering tables and rows
 *
 * Pure functions: DbMeta in, new DbMeta out, the input is never mutated. Tables and columns are referred
 * to by name, like everywhere else, so the functions for renaming are here too.
 *
 *   getNote(meta, "users")                  note of the table, undefined when there is none
 *   getNote(meta, "users", "email")         note of the column
 *   setNote(meta, "users", "email", note)   null removes the note
 *   getData(meta, "users", "email")         data of the column (without the column: of the table)
 *   setData(meta, "users", "email", data)   undefined removes the data
 *   pruneMeta(schema, meta)                 without what belongs to tables and columns which don't exist: what
 *                                           is emitted
 */

import type { ColumnMeta, DbMeta, DbSchema, Note, TableMeta } from "./schema.ts";

export const EMPTY_META: DbMeta = { version: 1, tables: {} };

// what is kept for a table itself, or for one of its columns: { note?, data? }
type Entry = ColumnMeta;

const tableOf = (meta: DbMeta, table: string): TableMeta | undefined =>
  Object.hasOwn(meta.tables, table) ? meta.tables[table] : undefined;

function entryOf(meta: DbMeta, table: string, column?: string): Entry | undefined {
  const entry = tableOf(meta, table);
  if (!entry || column === undefined) return entry;
  return entry.columns && Object.hasOwn(entry.columns, column) ? entry.columns[column] : undefined;
}

export const getNote = (meta: DbMeta, table: string, column?: string): Note | undefined =>
  entryOf(meta, table, column)?.note;

export const getData = (meta: DbMeta, table: string, column?: string): unknown => entryOf(meta, table, column)?.data;

// only what is there: no note / no data means no key
const clean = (entry: Entry): Entry => {
  const next: Entry = {};
  if (entry.note) next.note = entry.note;
  if (entry.data !== undefined) next.data = entry.data;
  return next;
};

// the entry of a table (column undefined) or of a column replaced. Entries with nothing in them are not kept
function withEntry(meta: DbMeta, table: string, column: string | undefined, entry: Entry): DbMeta {
  const current = tableOf(meta, table) ?? {};
  const columns = { ...current.columns };
  let own = clean(current);
  if (column === undefined) {
    own = clean(entry);
  } else {
    const next = clean(entry);
    if (Object.keys(next).length) columns[column] = next;
    else delete columns[column];
  }
  const next: TableMeta = { ...own };
  if (Object.keys(columns).length) next.columns = columns;

  const tables = { ...meta.tables };
  if (Object.keys(next).length) tables[table] = next;
  else delete tables[table];
  return { ...meta, tables };
}

export function setNote(meta: DbMeta, table: string, column: string | undefined, note: Note | null): DbMeta {
  const entry = { ...entryOf(meta, table, column) };
  if (note) entry.note = note;
  else delete entry.note;
  return withEntry(meta, table, column, entry);
}

export function setData(meta: DbMeta, table: string, column: string | undefined, data: unknown): DbMeta {
  return withEntry(meta, table, column, { ...entryOf(meta, table, column), data });
}

export function renameTableMeta(meta: DbMeta, from: string, to: string): DbMeta {
  if (!Object.hasOwn(meta.tables, from)) return meta;
  const tables = { ...meta.tables, [to]: meta.tables[from] };
  delete tables[from];
  return { ...meta, tables };
}

export function renameColumnMeta(meta: DbMeta, table: string, from: string, to: string): DbMeta {
  const entry = entryOf(meta, table, from);
  if (!entry) return meta;
  return withEntry(withEntry(meta, table, from, {}), table, to, entry);
}

/**
 * The document to emit: only what belongs to tables and columns existing in the schema, in the order of the
 * schema.
 */
export function pruneMeta(schema: DbSchema, meta: DbMeta): DbMeta {
  let next: DbMeta = { version: 1, tables: {} };
  for (const table of schema.tables) {
    const own = entryOf(meta, table.name);
    if (own) next = withEntry(next, table.name, undefined, own);
    for (const column of table.columns) {
      const entry = entryOf(meta, table.name, column.name);
      if (entry) next = withEntry(next, table.name, column.name, entry);
    }
  }
  return next;
}
