import { useEffect, useState } from "react";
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

// ---- the technique: the css file (public/theme.css) imported as a module. The browser loads it and gives
//      a ready CSSStyleSheet, once for the page: every import of the same address gets the same object.
//      A "CSS module script": not every browser has it, check before relying on it.
//      The import is dynamic and its address is built at runtime, so the bundler leaves it to the browser
const loadTheme = async () => {
  const url = new URL(`${import.meta.env.BASE_URL}theme.css`, location.href).href;
  const module: { default: CSSStyleSheet } = await import(/* @vite-ignore */ url, { with: { type: "css" } });
  return module.default;
};

export default function App() {
  // undefined until the file arrives: the diagram is drawn with its own styles first
  const [css, setCss] = useState<CSSStyleSheet>();

  useEffect(() => {
    loadTheme().then(setCss);
  }, []);

  return (
    // <DbDiagram /> fills its parent, which has to have a size
    <div style={{ height: "100vh" }}>
      <DbDiagram schemas={SCHEMA} css={css} />
    </div>
  );
}
