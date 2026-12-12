import RowView from "./dbdiagram/RowView.tsx";
import type { RowProps } from "./dbdiagram/types.ts";
import type { DbNotes, DbPositions, DbSchema } from "./wc/schema.ts";

// what this application keeps with every column. The diagram never reads it: it carries `meta` through every
// change, undo, save and load, and gives it to the component rendering the row
type ColumnMeta = { starred?: boolean };

// The type parameter of <DbDiagram<DemoTypes> />: from it props.meta and props.onMeta() below are typed
// (DbSchema<metadata of a table, metadata of a column>, tables have none here)
export type DemoTypes = {
  schema: DbSchema<undefined, ColumnMeta>;
  positions: DbPositions;
  notes: DbNotes;
};

// The default row (<RowView />) with one thing added: a star. In the schema it looks like this:
//   { "name": "email", "type": "varchar(255)", "meta": { "starred": true } }
export default function StarRow(props: RowProps<DemoTypes>) {
  const starred = props.meta?.starred === true;
  return (
    <RowView<DemoTypes> {...props}>
      <button
        type="button"
        className={`star${starred ? " on" : ""}`}
        aria-label={starred ? "Remove the star" : "Star the column"}
        // onMeta() puts the value in the schema, which then comes back through onSchemas like any other
        // change. No star: no metadata at all, instead of { starred: false } in every column
        onClick={() => props.onMeta(starred ? undefined : { ...props.meta, starred: true })}
      >
        ★
      </button>
    </RowView>
  );
}
