import RowView from "./dbdiagram/RowView.tsx";
import type { RowProps } from "./dbdiagram/types.ts";
import type { DbMeta, DbPositions, DbSchema } from "./wc/schema.ts";

// what this application keeps with every column. The diagram never reads it: it carries `extra` through every
// change, undo, save and load, and gives it to the component rendering the row
type ColumnExtra = { starred?: boolean };

// The type parameter of <DbDiagram<DemoTypes> />: from it props.extra and props.onExtra() below are typed
// (DbSchema<extra of a table, extra of a column>, tables have none here)
export type DemoTypes = {
  schema: DbSchema<undefined, ColumnExtra>;
  positions: DbPositions;
  meta: DbMeta;
};

// The default row (<RowView />) with one thing added: a star. In the schema it looks like this:
//   { "name": "email", "type": "varchar(255)", "extra": { "starred": true } }
export default function StarRow(props: RowProps<DemoTypes>) {
  const starred = props.extra?.starred === true;
  return (
    <RowView<DemoTypes> {...props}>
      <button
        type="button"
        className={`star${starred ? " on" : ""}`}
        aria-label={starred ? "Remove the star" : "Star the column"}
        // onExtra() puts the value in the schema, which then comes back through onSchemas like any other
        // change. No star: no `extra` at all, instead of { starred: false } in every column
        onClick={() => props.onExtra(starred ? undefined : { ...props.extra, starred: true })}
      >
        ★
      </button>
    </RowView>
  );
}
