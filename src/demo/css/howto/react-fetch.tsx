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

// ---- the technique: a separate css file (public/theme.css), fetched once and turned into one CSSStyleSheet.
//      The promise is kept outside of the component: one request and one stylesheet for the page, however
//      many diagrams ask for it
let theme: Promise<CSSStyleSheet> | undefined;

const loadTheme = () =>
  (theme ??= fetch(`${import.meta.env.BASE_URL}theme.css`)
    .then((response) => response.text())
    .then((text) => new CSSStyleSheet().replace(text)));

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
