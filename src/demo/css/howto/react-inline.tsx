import DbDiagram from "./dbdiagram/DbDiagram.tsx";
import type { DbSchema } from "./wc/schema.ts";
// ---- the technique: "?inline" makes the bundler give the TEXT of the css file (without it Vite would add the
//      file to the page, where it can't reach the inside of the diagram)
import text from "./theme.css?inline";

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

// one stylesheet for the whole application: parsed once, shared by every <DbDiagram css={theme} />
const theme = new CSSStyleSheet();
theme.replaceSync(text);

export default function App() {
  return (
    // <DbDiagram /> fills its parent, which has to have a size
    <div style={{ height: "100vh" }}>
      <DbDiagram schemas={SCHEMA} css={theme} />
    </div>
  );
}
