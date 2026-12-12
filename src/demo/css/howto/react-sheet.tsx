import DbDiagram from "./dbdiagram/DbDiagram.tsx";
import type { DbSchema } from "./wc/schema.ts";

const SCHEMA: DbSchema = {
  version: 1,
  tables: [
    {
      name: "users",
      columns: [
        { name: "id", type: "int", primaryKey: true, autoIncrement: true },
        { name: "email", type: "varchar(255)", unique: true },
      ],
    },
    {
      name: "orders",
      columns: [
        { name: "id", type: "int", primaryKey: true, autoIncrement: true },
        { name: "user_id", type: "int" },
      ],
    },
  ],
  relations: [{ from: { table: "orders", column: "user_id" }, to: { table: "users", column: "id" } }],
};

// ---- the technique: a CSSStyleSheet created once (outside of the component), given to the prop `css`.
//      A string is parsed again by every diagram it is given to. A stylesheet is parsed here, once, and
//      every <DbDiagram css={theme} /> shares it
const theme = new CSSStyleSheet();
theme.replaceSync(`
  .dbd-table { border-width: 2px; border-color: var(--dbd-text); border-radius: 0; box-shadow: 4px 4px 0 var(--dbd-text); }
  .dbd-header { border-radius: 0; letter-spacing: 0.5px; text-transform: uppercase; }
  .dbd-relation-line { stroke-dasharray: 6 4; }
`);

export default function App() {
  return (
    // <DbDiagram /> fills its parent, which has to have a size
    <div style={{ height: "100vh" }}>
      <DbDiagram schemas={SCHEMA} css={theme} />
    </div>
  );
}
