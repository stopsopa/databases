// registers <db-diagram>
import "./wc/index.ts";
import type { DbDiagramElement, DbSchema } from "./wc/index.ts";
// ---- the technique: "?inline" makes the bundler give the TEXT of the css file (without it Vite would add the
//      file to the page, where it can't reach the inside of the diagram)
import text from "./theme.css?inline";

// one stylesheet for the whole application: parsed once, shared by every diagram given this object
const theme = new CSSStyleSheet();
theme.replaceSync(text);

const schema: DbSchema = {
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

const diagram = document.querySelector<DbDiagramElement>("db-diagram")!;

diagram.schemas = schema;
diagram.css = theme;
