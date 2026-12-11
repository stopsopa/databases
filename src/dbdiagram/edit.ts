/**
 * Every change of the structure the UI of <DbDiagram /> can make, as pure functions: DbSchema in, new DbSchema out,
 * the input is never mutated.
 *
 * They keep the references consistent (renaming a table or a column renames it in relations too, removing one
 * removes its relations), but they don't validate: the component passes the result through validateSchema()
 * before emitting it, which is what rejects for example a rename to a name already taken.
 */

import type { Column, ColumnRef, DbSchema, Relation, Table } from "./schema.ts";

const mapTable = (schema: DbSchema, name: string, fn: (table: Table) => Table): DbSchema => ({
  ...schema,
  tables: schema.tables.map((table) => (table.name === name ? fn(table) : table)),
});

const mapRefs = (schema: DbSchema, fn: (ref: ColumnRef) => ColumnRef): Relation[] =>
  schema.relations.map((relation) => ({ ...relation, from: fn(relation.from), to: fn(relation.to) }));

// first of: base, base_2, base_3... which is not taken
const freeName = (base: string, taken: string[]) => {
  if (!taken.includes(base)) return base;
  let i = 2;
  while (taken.includes(`${base}_${i}`)) i += 1;
  return `${base}_${i}`;
};

export function addTable(schema: DbSchema): { schema: DbSchema; name: string } {
  const name = freeName(
    "new_table",
    schema.tables.map((t) => t.name),
  );
  const table: Table = {
    name,
    columns: [{ name: "id", type: "int", primaryKey: true, autoIncrement: true }],
  };
  return { schema: { ...schema, tables: [...schema.tables, table] }, name };
}

export function renameTable(schema: DbSchema, from: string, to: string): DbSchema {
  return {
    ...mapTable(schema, from, (table) => ({ ...table, name: to })),
    relations: mapRefs(schema, (ref) => (ref.table === from ? { ...ref, table: to } : ref)),
  };
}

export function removeTable(schema: DbSchema, name: string): DbSchema {
  return {
    ...schema,
    tables: schema.tables.filter((table) => table.name !== name),
    relations: schema.relations.filter((r) => r.from.table !== name && r.to.table !== name),
  };
}

export function addColumn(schema: DbSchema, table: string): DbSchema {
  return mapTable(schema, table, (t) => {
    const name = freeName(
      "column",
      t.columns.map((c) => c.name),
    );
    return { ...t, columns: [...t.columns, { name, type: "varchar(255)", nullable: true }] };
  });
}

/**
 * Keys of the patch set to undefined are removed from the column (that is how a flag goes back to its default
 * without leaving "nullable": false all over the JSON).
 */
export function updateColumn(schema: DbSchema, table: string, column: string, patch: Partial<Column>): DbSchema {
  const next = mapTable(schema, table, (t) => ({
    ...t,
    columns: t.columns.map((c) => {
      if (c.name !== column) return c;
      const merged: Record<string, unknown> = { ...c, ...patch };
      for (const key of Object.keys(merged)) {
        if (merged[key] === undefined) delete merged[key];
      }
      return merged as Column;
    }),
  }));

  if (patch.name === undefined || patch.name === column) return next;

  const renamed = patch.name;
  return {
    ...next,
    relations: mapRefs(next, (ref) =>
      ref.table === table && ref.column === column ? { ...ref, column: renamed } : ref,
    ),
  };
}

export function removeColumn(schema: DbSchema, table: string, column: string): DbSchema {
  const is = (ref: ColumnRef) => ref.table === table && ref.column === column;
  return {
    ...mapTable(schema, table, (t) => ({ ...t, columns: t.columns.filter((c) => c.name !== column) })),
    relations: schema.relations.filter((r) => !is(r.from) && !is(r.to)),
  };
}

export function addRelation(schema: DbSchema, from: ColumnRef, to: ColumnRef): DbSchema {
  return { ...schema, relations: [...schema.relations, { from, to }] };
}

export function removeRelation(schema: DbSchema, index: number): DbSchema {
  return { ...schema, relations: schema.relations.filter((_, i) => i !== index) };
}
