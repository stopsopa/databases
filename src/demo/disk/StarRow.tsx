/**
 * Demo of a custom row of <DbDiagram /> and of the metadata (not a part of the component, it lives next to
 * DemoDisk.tsx on purpose): the default row with one thing added, a star which is kept in the metadata of the column.
 *
 *   <DbDiagram<DemoTypes> renderRow={StarRow} ... />
 *
 * Clicking the star calls onMeta(), the diagram puts the value in `meta` of the column in the schema and emits
 * it through onSchemas like any other change (so it is saved to data/schema.json, and ctrl + Z takes it back):
 *
 *   { "name": "email", "type": "varchar(255)", "meta": { "starred": true } }
 *
 * DemoTypes is the type parameter of the diagram: it says what `meta` of a column is, and from there
 * props.meta and props.onMeta() below are typed.
 */

import RowView from "../../dbdiagram/RowView.tsx";
import type { DbNotes, DbPositions, DbSchema } from "../../dbdiagram/schema.ts";
import type { RowProps } from "../../dbdiagram/types.ts";

// metadata of a table: none in this demo. Of a column: the star
type ColumnMeta = { starred?: boolean };

export type DemoTypes = {
  schema: DbSchema<undefined, ColumnMeta>;
  positions: DbPositions;
  notes: DbNotes;
};

export default function StarRow(props: RowProps<DemoTypes>) {
  const starred = props.meta?.starred === true;
  return (
    <RowView<DemoTypes> {...props}>
      <button
        type="button"
        className={`app-star${starred ? " app-on" : ""}`}
        aria-label={starred ? "Remove the star" : "Star the column"}
        // no star: no metadata at all, instead of { starred: false } in every column
        onClick={() => props.onMeta(starred ? undefined : { ...props.meta, starred: true })}
      >
        ★
      </button>
    </RowView>
  );
}
