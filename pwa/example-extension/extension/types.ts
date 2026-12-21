// The types of this project: what it keeps with tables and columns besides what the diagram knows.
//
// Two places are there for it, use any or both:
//   `extra` of a table / a column in the schema     DbSchema<extra of a table, extra of a column>
//   `data` of a table / a column in the metadata    DbMeta<data of a table, data of a column>
//
// The diagram never reads them: it carries them through every change, renaming, undo and saving, and gives
// them to the functions of view.ts. Only types live in this file, nothing of it runs.
import type { DbMeta, DbPositions, DbSchema } from "db-diagram";

// kept with every column, in meta.json next to its note
export type ColumnData = { color?: string };

// the type parameter of the diagram: the standard documents, with `data` of a column being ours
export type Types = {
  schema: DbSchema;
  positions: DbPositions;
  meta: DbMeta<undefined, ColumnData>;
};
