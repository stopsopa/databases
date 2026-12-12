import { useState } from "react";
import DbDiagram from "./dbdiagram/DbDiagram.tsx";
import { formatIssue, validateSchema } from "./wc/schema.ts";
import type { DbSchema } from "./wc/schema.ts";
import "./App.css";

// Where the three documents are kept is up to the application. Here: localStorage. The demo of this page
// does the same with fetch() and a server writing three files (GET /api/diagram, PUT /api/schema...)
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

const pretty = (value: unknown) => JSON.stringify(value, null, 2);

export default function App() {
  // the props take objects (what JSON.parse() returns), never JSON text
  const [schema, setSchema] = useState<unknown>(() => stored("schema") ?? STARTER);
  const [positions, setPositions] = useState<unknown>(() => stored("positions"));
  const [notes, setNotes] = useState<unknown>(() => stored("notes"));

  // the live JSON editor: what the textarea shows, and why it is not applied
  const [text, setText] = useState(() => pretty(schema));
  const [error, setError] = useState<string | null>(null);

  // typed in the textarea: given to the diagram (and saved) only when it is a valid schema
  const edit = (next: string) => {
    setText(next);
    let json: unknown;
    try {
      json = JSON.parse(next);
    } catch (e) {
      return setError((e as Error).message);
    }
    const result = validateSchema(json);
    if (!result.ok) return setError(result.issues.map(formatIssue).join("\n"));
    setError(null);
    setSchema(result.value); // another object: the diagram replaces its schema with it
    store("schema", result.value);
  };

  return (
    <div className="app">
      <main>
        {/* <DbDiagram /> fills its parent, which has to have a size */}
        <div className="diagram">
          <DbDiagram
            schemas={schema}
            positions={positions}
            notes={notes}
            // every change made in the diagram: the whole document, an object ready for JSON.stringify().
            // Passing back what a callback gave changes nothing in the diagram
            onSchemas={(next) => {
              setSchema(next);
              setText(pretty(next));
              setError(null);
              store("schema", next);
            }}
            onPositions={(next) => {
              setPositions(next);
              store("positions", next);
            }}
            onNotes={(next) => {
              setNotes(next);
              store("notes", next);
            }}
          />
        </div>

        <aside>
          <textarea spellCheck={false} value={text} onChange={(e) => edit(e.target.value)} />
          {error && <pre>{error}</pre>}
        </aside>
      </main>
    </div>
  );
}
