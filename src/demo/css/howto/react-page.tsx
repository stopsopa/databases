import DbDiagram from "./dbdiagram/DbDiagram.tsx";
import type { DbSchema } from "./wc/schema.ts";
// ---- the technique: plain css of the page (./App.css), the diagram only gets a class to be found by
import "./App.css";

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

export default function App() {
  return (
    // <DbDiagram /> fills its parent, which has to have a size
    <div style={{ height: "100vh" }}>
      <DbDiagram schemas={SCHEMA} className="themed" />
    </div>
  );
}
