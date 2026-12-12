import { useState } from "react";
import DbDiagram from "./dbdiagram/DbDiagram.tsx";
import { formatIssue, validateSchema } from "./wc/schema.ts";
import type { DbSchema } from "./wc/schema.ts";
import StarRow from "./StarRow.tsx";
import type { DemoTypes } from "./StarRow.tsx";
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

// The star of StarRow.tsx is rendered inside of the diagram, which is a shadow root: the css of the page
// doesn't reach it, the styles go in through the prop `css`
const STAR_CSS = `
  .star { padding: 0 2px; border: 0; background: none; color: var(--dbd-line); font-size: 13px; line-height: 1; }
  .star.on { color: #e0a100; }
`;

const pretty = (value: unknown) => JSON.stringify(value, null, 2);

export default function App() {
  // the props take objects (what JSON.parse() returns), never JSON text
  const [schema, setSchema] = useState<unknown>(() => stored("schema") ?? STARTER);
  const [positions, setPositions] = useState<unknown>(() => stored("positions"));
  const [notes, setNotes] = useState<unknown>(() => stored("notes"));
  const [stars, setStars] = useState(false);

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
      <header>
        <label>
          <input type="checkbox" checked={stars} onChange={(e) => setStars(e.target.checked)} />
          Custom rows (metadata demo)
        </label>
      </header>

      <main>
        {/* <DbDiagram /> fills its parent, which has to have a size */}
        <div className="diagram">
          <DbDiagram<DemoTypes>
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
            // a React component drawing a row. undefined: the default row
            renderRow={stars ? StarRow : undefined}
            css={STAR_CSS}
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
