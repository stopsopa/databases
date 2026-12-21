// The types of this project: what it keeps with tables and columns besides what the diagram knows.
//
// Two places are there for it, use any or both:
//   `extra` of a table / a column in the schema     DbSchema<extra of a table, extra of a column>
//   `data` of a table / a column in the metadata    DbMeta<data of a table, data of a column>
//
// The diagram never reads them: it carries them through every change, renaming, undo and saving, and gives
// them to the functions of view.ts. Only types live in this file, nothing of it runs.
//
// One key is taken: the app keeps the color of a row in `color` of the `data` of its column. So `data` of
// a column of your own is an object, with your keys next to that one.
import type { DbMeta, DbPositions, DbSchema } from "db-diagram";

// kept with every column, in schema.json: it says something about the structure, so it belongs there
export type ColumnExtra = { pii?: boolean };

// the type parameter of the diagram: the standard documents, with `extra` of a column being ours
export type Types = {
  schema: DbSchema<undefined, ColumnExtra>;
  positions: DbPositions;
  meta: DbMeta;
};
