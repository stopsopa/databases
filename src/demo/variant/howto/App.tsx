import { useState } from "react";
import DbDiagram from "./dbdiagram/DbDiagram.tsx";
import type { Variant } from "./dbdiagram/types.ts";
import type { DbSchema } from "./wc/schema.ts";
import "./App.css";

// Where the three documents are kept is up to the application. Here: localStorage, a real page talks to its server
const stored = (name: string) => JSON.parse(localStorage.getItem(`db-diagram-${name}`) ?? "null") ?? undefined;
const store = (name: string, value: unknown) => localStorage.setItem(`db-diagram-${name}`, JSON.stringify(value));

const STARTER: DbSchema = {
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
  // ---- the whole feature: the prop `variant`, "compact" (the default one, also when the prop is not given) or
  //      "comfortable". It can change at any time: the same documents are drawn the other way
  const [variant, setVariant] = useState<Variant>("comfortable");

  // the rest is the same as with the default look
  const [schema, setSchema] = useState<unknown>(() => stored("schema") ?? STARTER);
  const [positions, setPositions] = useState<unknown>(() => stored("positions"));
  const [meta, setMeta] = useState<unknown>(() => stored("meta"));

  return (
    <div className="app">
      <header>
        <label>
          <input
            type="checkbox"
            checked={variant === "comfortable"}
            onChange={(e) => setVariant(e.target.checked ? "comfortable" : "compact")}
          />{" "}
          comfortable
        </label>
      </header>
      <main>
        <DbDiagram
          variant={variant}
          schemas={schema}
          positions={positions}
          meta={meta}
          onSchemas={(next) => {
            setSchema(next);
            store("schema", next);
          }}
          onPositions={(next) => {
            setPositions(next);
            store("positions", next);
          }}
          onMeta={(next) => {
            setMeta(next);
            store("meta", next);
          }}
        />
      </main>
    </div>
  );
}
