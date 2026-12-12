/**
 * Demo of a custom row of <DbDiagram /> and of the schema extended (not a part of the component, it lives next to
 * DemoStars.tsx on purpose): the default row with one thing added, a star which is kept in `extra` of the column,
 * in the schema.
 *
 *   <DbDiagram<DemoTypes> renderRow={StarRow} ... />
 *
 * Clicking the star calls onExtra(), the diagram puts the value in `extra` of the column in the schema and emits
 * it through onSchemas like any other change (so it is saved to data/schema.json, and ctrl + Z takes it back):
 *
 *   { "name": "email", "type": "varchar(255)", "extra": { "starred": true } }
 *
 * DemoTypes is the type parameter of the diagram: it says what `extra` of a column is, and from there
 * props.extra and props.onExtra() below are typed.
 */

import RowView from "../../dbdiagram/RowView.tsx";
import type { DbMeta, DbPositions, DbSchema } from "../../wc/schema.ts";
import type { RowProps } from "../../dbdiagram/types.ts";

// `extra` of a table: none in this demo. Of a column: the star
type ColumnExtra = { starred?: boolean };

export type DemoTypes = {
  schema: DbSchema<undefined, ColumnExtra>;
  positions: DbPositions;
  meta: DbMeta;
};

export default function StarRow(props: RowProps<DemoTypes>) {
  const starred = props.extra?.starred === true;
  return (
    <RowView<DemoTypes> {...props}>
      <button
        type="button"
        className={`app-star${starred ? " app-on" : ""}`}
        aria-label={starred ? "Remove the star" : "Star the column"}
        // no star: no `extra` at all, instead of { starred: false } in every column
        onClick={() => props.onExtra(starred ? undefined : { ...props.extra, starred: true })}
      >
        ★
      </button>
    </RowView>
  );
}
