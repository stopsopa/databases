---
name: dbdiagram-react
description: <DbDiagram /> React component (database diagram from JSON).
license: GPL-2.0-only
metadata:
  author: stopsopa
  version: "1.1.0"
  website: https://github.com/stopsopa/databases
  created: "2026-12-12 00:27:57"
---

# `<DbDiagram />` in a React project

A component drawing a relational database: tables and relations between columns on an infinite canvas, editable
(drag, rename, add, relate, notes, undo, save / load). Three JSON documents go in through props, every change
comes out through a callback. A thin wrapper of the web component `<db-diagram>`, which does all the work in
its own shadow root.

- Demos, each with the full code in its "How to build it" tab: https://stopsopa.github.io/databases/
- Source (every file starts with a comment): https://github.com/stopsopa/databases/tree/main/src
- If this file and the code disagree, the code wins. Without React: the skill `dbdiagram-vanilla`.

## 1. Get it

Two directories of the repository, copied as they are, next to each other. Not an npm package.

```sh
npx degit stopsopa/databases/src/wc src/wc                 # the web component <db-diagram>
npx degit stopsopa/databases/src/dbdiagram src/dbdiagram   # <DbDiagram />, the React wrapper of it
npm install interestfor                                    # the one package the web component needs
```

Needs: the two directories in the same directory (any, the wrapper imports `../wc/`), TypeScript with
`"allowImportingTsExtensions": true` (the imports carry `.ts` / `.tsx`), a bundler giving the text of css for
`?inline` imports (how the styles get into the shadow root, Vite does), `react` + `react-dom` (developed on 19).
A project from `npm create vite@latest -- --template react-ts` has all of it. Nothing to set up in the entry
file, no global css.

## 2. Use it

```tsx
import { useState } from "react";
import DbDiagram from "./dbdiagram/DbDiagram.tsx";
import type { DbMeta, DbPositions, DbSchema } from "./wc/schema.ts";

const STARTER: DbSchema = {
  version: 1,
  tables: [
    { name: "users", columns: [{ name: "id", type: "int", primaryKey: true }] },
    { name: "orders", columns: [{ name: "user_id", type: "int" }] },
  ],
  relations: [{ from: { table: "orders", column: "user_id" }, to: { table: "users", column: "id" } }],
};

export default function App() {
  // objects (what JSON.parse() returns), never JSON text
  const [schema, setSchema] = useState<DbSchema>(STARTER);
  const [positions, setPositions] = useState<DbPositions>();
  const [meta, setMeta] = useState<DbMeta>();

  return (
    // <DbDiagram /> fills its parent, which has to have a size
    <div style={{ height: "100vh" }}>
      <DbDiagram
        schemas={schema}
        positions={positions}
        meta={meta}
        // the whole document after every change made in the diagram: save it here
        onSchemas={setSchema}
        onPositions={setPositions}
        onMeta={setMeta}
      />
    </div>
  );
}
```

How the data flows, the part which differs from a usual controlled component:

- The diagram keeps the documents itself. A change made in the UI is drawn at once and reported by a callback.
- A prop is given to the diagram only when it changed **by identity**. Passing back what a callback gave
  changes nothing, passing another object replaces that document.
- A prop which stays `undefined` never resets what the user did, so the callbacks are optional.
- To load a different diagram from scratch (new undo history, new view) give the component a new `key`.

**The component fills its parent, which has to have a size.** A diagram which is not visible almost always sits
in a parent with no height.

## 3. Props

| Prop                                 | What                                                                           |
| ------------------------------------ | ------------------------------------------------------------------------------ |
| `schemas` (required)                 | `DbSchema`: tables, columns, relations                                         |
| `positions`                          | `DbPositions`: where each table is. `undefined`: cascade layout                |
| `meta`                               | `DbMeta`: metadata of each table and column (notes, data of your own)          |
| `onSchemas`, `onPositions`, `onMeta` | `(document) => void`: the whole document after a change made in the UI         |
| `renderRow`, `renderTable`           | React components drawing a row / a table, see 6.                               |
| `renderNote`                         | `(note, box: HTMLElement) => void`: fills the tooltip of a note, plain DOM     |
| `css`                                | css for the inside of the diagram: a string, a `CSSStyleSheet` or an array, 5. |
| `variant`                            | `"compact"` (default) \| `"comfortable"` (type `Variant`). Compact: the look   |
|                                      | of the designer of phpMyAdmin, small tables, straight lines, controls of a row |
|                                      | and "+ column" next to the table on hover. Comfortable: bigger tables, all     |
|                                      | controls inside, curved lines. Same documents, switch at any time              |
| `generateName`                       | `() => string`: names what "Save" saves                                        |
| `viewPadding`                        | default 24: the corner of the tables at the start                              |
| `noteMaxWidth`, `noteMaxHeight`      | biggest size of the tooltip of a note (a longer one is scrolled). Default      |
|                                      | `"50vw"`, `"none"`. Number = px, string = any css length                       |
| `className`                          | of the element                                                                 |

The methods of the element (`undo()`, `redo()`, `fit()`, `save()`, `load()`) are not exposed by the wrapper.

## 4. The three documents

Three channels, separate on purpose: `schemas` is the structure (worth versioning), `positions` the layout
(changes on every drag), `meta` the metadata: everything else kept about a table or a column, a note first of
all. Tables are identified by name, columns by name inside of a table, there are no ids. The types with a
comment on every field: `src/wc/schema.ts`.

```ts
// DbSchema
{
  version: 1,
  tables: [
    {
      name: "users",                       // unique in the schema
      comment: "...",                      // optional
      color: "#2f6fed",                    // optional: any css color, accent of the header
      extra: { anything: true },           // optional: data of your application, see 6.
      columns: [
        {
          name: "id",                      // unique in the table
          type: "int",                     // free text, as in SQL: "varchar(255)", "decimal(10,2)"
          primaryKey: true,                // flags, all optional, default false:
          nullable: false,                 //   primaryKey, nullable, unique, autoIncrement
          default: 0,                      // optional: string | number | boolean | null (null = DEFAULT NULL)
          comment: "...",                  // optional
          extra: { anything: true },       // optional
        },
      ],
    },
  ],
  relations: [
    {
      from: { table: "orders", column: "user_id" },   // the column holding the foreign key
      to: { table: "users", column: "id" },           // the column it references
      name: "fk_orders_user",                         // optional
      kind: "many-to-one",                            // optional: "many-to-one" (default) | "one-to-one"
      onDelete: "cascade",                            // optional, also onUpdate:
    },                                                //   "cascade" | "restrict" | "set null" | "no action"
  ],
}

// DbPositions
{
  version: 1,
  tables: {
    users: { x: 40, y: 40 },               // top left corner on the canvas, pixels at zoom 1
    orders: {
      x: 360,
      y: 120,
      // optional: lines of relations led by hand, kept on the table with the foreign key
      bezier: [{ column: "user_id", to: { table: "users", column: "id" }, points: [{ x: 300, y: 90 }] }],
    },
  },
}

// DbMeta. For a table and for each of its columns the same two keys, both optional
{
  version: 1,
  tables: {
    users: {
      note: { type: "markdown", note: "text" },   // the note written in the diagram. type: "markdown" | "text"
      data: { anything: true },                   // data of your application, see 6.
      columns: { email: { note: { type: "text", note: "text" }, data: { anything: true } } },
    },
  },
}
```

- Everything is validated: an invalid document shows the list of problems (with paths) instead of the diagram,
  a change made in the UI which would break the schema is refused with a message.
- Unknown keys are errors (catches typos). Data of your own goes to `extra` (schema) and `data` (meta) only.
- Names of not existing tables / columns in positions and meta are ignored. Renaming a table or a column in
  the UI keeps its positions and its metadata, removing it drops them.
- To validate yourself (JSON typed by the user, read from a file):

  ```ts
  import { formatIssue, validateSchema } from "./wc/schema.ts"; // also validatePositions, validateMeta, assert*

  const result = validateSchema(JSON.parse(text));
  if (result.ok) setSchema(result.value);
  else setError(result.issues.map(formatIssue).join("\n"));
  ```

## 5. Styling

The diagram is a shadow root: the css of the page (and css modules, Tailwind classes...) doesn't reach its
inside. Every way in, each one a demo of its own (group "Styling" of https://stopsopa.github.io/databases/):

| Technique                              | Written in | Set up                       | Only a group of diagrams      |
| -------------------------------------- | ---------- | ---------------------------- | ----------------------------- |
| css of the page: `--dbd-*`, `::part()` | html, css  | once for all instances       | `className` + a selector      |
| one `CSSStyleSheet` given to `css`     | js         | once (given to each diagram) | `className` + `:host(.class)` |
| a css file as one `CSSStyleSheet` (4.) | css, js    | once (given to each diagram) | the same                      |
| a string given to `css`                | js         | for each instance separately | give it only to those         |

```css
/* 1. css of the page: <DbDiagram className="themed" />. Variables (a dark theme follows prefers-color-scheme) */
.themed {
  --dbd-bg: #f6f7f9; /* also: --dbd-dot --dbd-surface --dbd-surface-2 --dbd-line --dbd-text */
  --dbd-accent: crimson; /*      --dbd-muted --dbd-danger --dbd-relation --dbd-shadow */
}

/* 2. css of the page. Parts: table | header | row | toolbar */
.themed::part(header) {
  text-transform: uppercase;
}
```

```tsx
// 3. any css as a string, injected after the styles of the diagram (so it wins). Parsed by every diagram given it
const CSS = `.dbd-table { border-radius: 0; } .dbd-relation-line { stroke-dasharray: 6 4; }`;

// 4. ONE CSSStyleSheet: parsed once, shared by every diagram given the same object. From a css file:
import text from "./theme.css?inline"; // "?inline": the text of the file, not added to the page

const theme = new CSSStyleSheet();
theme.replaceSync(text);
// one stylesheet, different groups: inside of it  :host(.themed) .dbd-table { ... }

<DbDiagram schemas={a} css={CSS} />;
<DbDiagram schemas={b} css={theme} className="themed" />;
```

- A string, an array or a `CSSStyleSheet` has to be a constant outside of the component (or memoized): a new
  one on every render is applied again.
- A css file which has to stay a separate file (not bundled): `fetch()` it once and keep the
  `new CSSStyleSheet().replace(text)` in state, or `import(url, { with: { type: "css" } })` (a CSS module script,
  not in every browser; the address has to be a full one, Vite rewrites relative dynamic imports).
- `css="@import ..."` doesn't work: constructed stylesheets ignore `@import`.
- Class names: `src/wc/db-diagram.css`. Don't override `--dbd-header-h`, `--dbd-row-h`, `--dbd-footer-h`,
  `--dbd-border` nor the heights of rows and headers: the lines of relations are calculated from them.

## 6. Data of your own + custom rows and tables

The diagram carries data of your application with every table and column, in two places. It never reads or
validates it: it keeps it through every change, renaming, undo, save and load, and gives it to the component
drawing the table / the row. The types come from the one type parameter of the component.

| Where                                       | In `props`    | Changed with      | Use it for                                    |
| ------------------------------------------- | ------------- | ----------------- | --------------------------------------------- |
| `extra` of a table / a column, in `schemas` | `props.extra` | `props.onExtra()` | what belongs to the structure of the database |
| `data` of a table / a column, in `meta`     | `props.data`  | `props.onData()`  | everything else (next to the note)            |

```tsx
import DbDiagram from "./dbdiagram/DbDiagram.tsx";
import RowView from "./dbdiagram/RowView.tsx";
import type { RowProps } from "./dbdiagram/types.ts";
import type { DbMeta, DbPositions, DbSchema } from "./wc/schema.ts";

// DbSchema<extra of a table, extra of a column>, DbMeta<data of a table, data of a column>
type Mine = {
  schema: DbSchema<undefined, { starred?: boolean }>;
  positions: DbPositions;
  meta: DbMeta<undefined, { color?: string }>;
};

// The default row (<RowView />) + a star kept in the schema: { name: "email", ..., extra: { starred: true } }
function StarRow(props: RowProps<Mine>) {
  const starred = props.extra?.starred === true;
  return (
    <RowView<Mine> {...props}>
      <button
        type="button"
        className={`star${starred ? " on" : ""}`}
        aria-label={starred ? "Remove the star" : "Star the column"}
        // puts the value in the schema, it comes back through onSchemas. undefined removes it.
        // In the metadata instead: props.data, props.onData(), comes back through onMeta
        onClick={() => props.onExtra(starred ? undefined : { ...props.extra, starred: true })}
      >
        ★
      </button>
    </RowView>
  );
}

// the star is rendered inside of the shadow root: its styles go through `css`
const STAR_CSS = `.star { border: 0; background: none; color: var(--dbd-line); } .star.on { color: #e0a100; }`;

<DbDiagram<Mine> schemas={schema} onSchemas={setSchema} renderRow={StarRow} css={STAR_CSS} />;
```

- **Define the component of a row / a table outside of the component rendering `<DbDiagram />`**: a new function
  on every render remounts all rows every time.
- `<RowView<Mine> ...>`, `<TableView<Mine> ...>`: the type parameter has to be written.
- `<RowView {...props}>children</RowView>`: the default row, children land before the pencil of the note.
  `<TableView {...props}>children</TableView>` (`./dbdiagram/TableView.tsx`): the default table, children land
  after the name in the header.
- Without them what the component returns is all there is in the row / the table. A table of your own has to put
  `props.rows` (an element, not a React node) somewhere inside of `props.element`, in an effect.
- Every `on...()` is one operation of the diagram: validated, undoable, reported through the callback.

| `RowProps`                         | What                                                                  |
| ---------------------------------- | --------------------------------------------------------------------- |
| `table`, `column`, `index`         | the table, the column, its position in the table                      |
| `extra`, `note`, `data`            | `column.extra` (schema); the note and the `data` of the column (meta) |
| `sorting`                          | true while the column is being dragged                                |
| `onUpdate(patch)`                  | changes the column, keys set to `undefined` are removed               |
| `onExtra(extra)`, `onData(data)`   | set `extra` / `data`, `undefined` removes it                          |
| `onRemove()`, `onNote()`           | remove the column, open the dialog of the note                        |
| `onNote(note)`                     | set the note with no dialog (`{ type, note }`, `null` removes it)     |
| `onStartLink(e)`, `onStartSort(e)` | for `onPointerDown` of handles of your own: relate / reorder          |
| `element`, `children`              | the element of the row, what `<RowView>` adds to the default row      |

`TableProps`: `table`, `extra`, `note`, `data`, `at`, `dragging`, `palette`, `rows`, `onRename(name)`,
`onColor(color)`, `onExtra(extra)`, `onData(data)`, `onRemove()`, `onAddColumn()`, `onNote()`, `element`,
`children`.

## 7. Mistakes to avoid

- JSON text given to a prop: it takes objects, `JSON.parse()` first.
- A parent with no height: nothing is visible.
- Expecting a controlled component: not passing back what `onSchemas` gave is fine, the diagram already has it.
  Resetting is done with a new object (one document) or a new `key` (everything).
- Styling the inside with the css of the page, css modules or Tailwind: only the variables, `::part()` and `css`
  get in.
- A row / table component, or the value of `css`, created inside of the component rendering the diagram.
- Old names: the third document was `notes` (`DbNotes`, `onNotes`) and `extra` was `meta` (`props.meta`,
  `props.onMeta()`). Not any more: `onMeta` is now the callback of the `meta` document.
- Editing `src/wc/` or `src/dbdiagram/` to add logic: they are copies. When a file needs a change (a bug, a
  missing option), patch minimally and tell the user what and why: it belongs upstream, in
  https://github.com/stopsopa/databases.
