---
name: dbdiagram-react
description: <DbDiagram /> React component (database diagram from JSON).
license: GPL-2.0-only
metadata:
  author: stopsopa
  version: "1.0.0"
  website: https://github.com/stopsopa/databases
  created: "2026-12-12 00:27:57"
---

# `<DbDiagram />` in a React project

A component drawing a relational database: tables and relations between columns on an infinite canvas, editable
(drag, rename, add, relate, undo, save / load). Driven by three JSON documents: they go in through props, every
change comes out through a callback. It is a thin wrapper of the web component `<db-diagram>`, which does all
the work in its own shadow root.

Live demos, each with the full code in its "How to build it" tab: https://stopsopa.github.io/databases/
Source (every file starts with a comment explaining it): https://github.com/stopsopa/databases/tree/main/src
If this file and the code disagree, the code wins.

Without React (a plain html page, the file from the CDN) use the skill `dbdiagram-vanilla` instead.

## 1. Get it

Two directories of the repository, copied as they are, next to each other. Not an npm package.

```sh
npx degit stopsopa/databases/src/wc src/wc                 # the web component <db-diagram>
npx degit stopsopa/databases/src/dbdiagram src/dbdiagram   # <DbDiagram />, the React wrapper of it
npm install interestfor                                    # the one package the web component needs
```

| Needs                                                  | Why                                                 |
| ------------------------------------------------------ | --------------------------------------------------- |
| `src/wc/` and `src/dbdiagram/` in the same directory   | the wrapper imports `../wc/`                        |
| TypeScript with `"allowImportingTsExtensions": true`   | the imports carry the `.ts` / `.tsx` extension      |
| a bundler giving the text of css for `?inline` imports | how the styles get into the shadow root (Vite does) |
| `react`, `react-dom` (developed on 19)                 |                                                     |

A project from `npm create vite@latest -- --template react-ts` has all of it. Nothing to set up in the entry
file, no global css. Other place than `src/`: any, as long as the two directories stay next to each other.

## 2. Use it

```tsx
import { useState } from "react";
import DbDiagram from "./dbdiagram/DbDiagram.tsx";
import type { DbMeta, DbPositions, DbSchema } from "./wc/schema.ts";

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
  changes nothing. Passing another object replaces that document.
- A prop which stays `undefined` never resets what the user did, so the callbacks are optional.
- To load a different diagram from scratch (new undo history, new view) give the component a new `key`.

**The component fills its parent, which has to have a size.** A diagram which is not visible almost always sits
in a parent with no height.

## 3. Props

| Prop                                 | What                                                                        |
| ------------------------------------ | --------------------------------------------------------------------------- |
| `schemas` (required)                 | `DbSchema`: tables, columns, relations                                      |
| `positions`                          | `DbPositions`: where each table is. `undefined`: cascade layout             |
| `meta`                               | `DbMeta`: metadata of each table and column (notes, data of your own)       |
| `onSchemas`, `onPositions`, `onMeta` | `(document) => void`: the whole document after a change made in the UI      |
| `renderRow`, `renderTable`           | React components drawing a row / a table, see "Custom rows and tables"      |
| `renderNote`                         | `(note, box: HTMLElement) => void`: fills the tooltip of a note, plain DOM  |
| `css`                                | css for the inside of the diagram: a string, a `CSSStyleSheet` or an array  |
| `generateName`                       | `() => string`: names what "Save" saves                                     |
| `viewPadding`                        | default 24: the corner of the tables at the start                           |
| `noteMaxWidth`, `noteMaxHeight`      | default `"50vw"`, `"none"` (no limit): number = px, string = any css length |
| `className`                          | of the element                                                              |

The methods of the element (`undo()`, `redo()`, `fit()`, `save()`, `load()`) are not exposed by the wrapper.

## 4. The three documents

Separate on purpose: the structure is worth versioning, positions change on every drag, and the metadata is
everything else somebody wants to remember about a table or a column (a note first of all).
Tables are identified by name, columns by name inside of a table, there are no ids. The types with a comment on
every field: `src/wc/schema.ts`.

```ts
// DbSchema
{
  version: 1,
  tables: [
    {
      name: "users",                       // unique in the schema
      comment: "...",                      // optional
      color: "#2f6fed",                    // optional: any css color, accent of the header
      extra: { anything: true },           // optional: data of your application, see "Data of your own"
      columns: [
        {
          name: "id",                      // unique in the table
          type: "int",                     // free text, as in SQL: "varchar(255)", "decimal(10,2)"
          primaryKey: true,                // all flags optional, default false
          nullable: false,
          unique: false,
          autoIncrement: true,
          default: 0,                      // optional: string | number | boolean | null (null = DEFAULT NULL)
          comment: "...",
          extra: { anything: true },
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
      onDelete: "cascade",                            // optional: "cascade" | "restrict" | "set null" | "no action"
      onUpdate: "cascade",
    },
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

// DbMeta: the metadata of tables and columns, their notes and data of your application
{
  version: 1,
  tables: {
    users: {
      // of the table itself. Both keys optional
      note: { type: "markdown", note: "text of the note" },   // written in the diagram. type: "markdown" | "text"
      data: { anything: true },                               // data of your application, see "Data of your own"
      // of its columns: the same two keys
      columns: { email: { note: { type: "text", note: "text of the note" }, data: { anything: true } } },
    },
  },
}
```

- Everything is validated: an invalid document shows the list of problems (with paths) instead of the diagram,
  a change made in the UI which would break the schema is refused with a message.
- Unknown keys are errors (catches typos). The places for data of your own are `extra` (schema) and `data`
  (meta).
- To validate yourself (JSON typed by the user, read from a file):

  ```ts
  import { formatIssue, validateSchema } from "./wc/schema.ts"; // also validatePositions, validateMeta, assert*

  const result = validateSchema(JSON.parse(text));
  if (result.ok) setSchema(result.value);
  else setError(result.issues.map(formatIssue).join("\n"));
  ```

## 5. Styling

The diagram is a shadow root: the css of the page (and css modules, Tailwind classes...) doesn't reach its
inside. What gets in:

```css
/* 1. variables, set on the element or any parent (a dark theme follows prefers-color-scheme) */
db-diagram {
  --dbd-bg: #f6f7f9; /* also: --dbd-dot --dbd-surface --dbd-surface-2 --dbd-line --dbd-text */
  --dbd-accent: crimson; /*      --dbd-muted --dbd-danger --dbd-relation --dbd-shadow */
}

/* 2. parts: table | header | row | toolbar */
db-diagram::part(header) {
  text-transform: uppercase;
}
```

```tsx
// 3. any css, injected into the shadow root after the styles of the diagram (so it wins).
//    An array or a CSSStyleSheet has to be a constant (or memoized): a new one on every render is applied again
const CSS = `
  .dbd-table { border-radius: 0; }
  .dbd-relation-line { stroke-dasharray: 6 4; }
`;

<DbDiagram schemas={schema} css={CSS} />;

// 4. the css in a file of its own and many diagrams on a page: give them all ONE CSSStyleSheet, made outside
//    of the component. A string is parsed by every diagram it is given to, a stylesheet once
import text from "./theme.css?inline"; // "?inline": the text of the file, not added to the page

const theme = new CSSStyleSheet();
theme.replaceSync(text);

<DbDiagram schemas={schema} css={theme} />;
```

`className` lands on the element, for 1. and 2. Every one of these as a page of its own (also a css file
fetched or imported as a CSS module script): the "Styling" demos of https://stopsopa.github.io/databases/.

Class names: `src/wc/db-diagram.css`. Don't override `--dbd-header-h`, `--dbd-row-h`, `--dbd-footer-h`,
`--dbd-border` nor the heights of rows and headers: the lines of relations are calculated from them.

## 6. Data of your own + custom rows and tables

The diagram can carry data of your application with every table and every column, in two places. It never reads
or validates it, it carries it through every change, renaming, undo, save and load, and gives it to the component
drawing the table / the row:

| Where                                       | In `props`    | Changed with      | Use it for                                    |
| ------------------------------------------- | ------------- | ----------------- | --------------------------------------------- |
| `extra` of a table / a column, in `schemas` | `props.extra` | `props.onExtra()` | what belongs to the structure of the database |
| `data` of a table / a column, in `meta`     | `props.data`  | `props.onData()`  | everything else (next to the note)            |

Their types come from the one type parameter of the component:

```tsx
import DbDiagram from "./dbdiagram/DbDiagram.tsx";
import RowView from "./dbdiagram/RowView.tsx";
import type { RowProps } from "./dbdiagram/types.ts";
import type { DbMeta, DbPositions, DbSchema } from "./wc/schema.ts";

// DbSchema<extra of a table, extra of a column>, DbMeta<data of a table, data of a column>
type Mine = {
  schema: DbSchema<undefined, { starred?: boolean }>;
  positions: DbPositions;
  meta: DbMeta; // DbMeta<undefined, { color?: string }> types props.data of a row the same way
};

// The default row (<RowView />) + a star. In the schema: { name: "email", ..., extra: { starred: true } }
function StarRow(props: RowProps<Mine>) {
  const starred = props.extra?.starred === true;
  return (
    <RowView<Mine> {...props}>
      <button
        type="button"
        className={`star${starred ? " on" : ""}`}
        aria-label={starred ? "Remove the star" : "Star the column"}
        // puts the value in the schema, it comes back through onSchemas. undefined removes it.
        // The same in the metadata: props.data, props.onData(), comes back through onMeta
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

| `RowProps`                         | What                                                             |
| ---------------------------------- | ---------------------------------------------------------------- |
| `table`, `column`, `index`         | the table, the column, its position in the table                 |
| `extra`                            | `column.extra` (schema)                                          |
| `note`, `data`                     | the note of the column and its `data` (meta)                     |
| `sorting`                          | true while the column is being dragged                           |
| `onUpdate(patch)`                  | changes the column, keys set to `undefined` are removed          |
| `onExtra(extra)`, `onData(data)`   | set `extra` / `data`, `undefined` removes it                     |
| `onRemove()`, `onNote()`           | remove the column, open the dialog of the note                   |
| `onStartLink(e)`, `onStartSort(e)` | for `onPointerDown` of handles of your own: relate / reorder     |
| `element`, `children`              | the element of the row, what `<RowView>` adds to the default row |

`TableProps`: `table`, `extra`, `note`, `data`, `at`, `dragging`, `palette`, `rows`, `onRename(name)`,
`onColor(color)`, `onExtra(extra)`, `onData(data)`, `onRemove()`, `onAddColumn()`, `onNote()`, `element`,
`children`.

Every `on...()` is one operation of the diagram: validated, undoable, reported through the callback.

## 7. Mistakes to avoid

- JSON text given to a prop: it takes objects, `JSON.parse()` first.
- A parent with no height: nothing is visible.
- Expecting a controlled component: not passing back what `onSchemas` gave is fine, the diagram already has it.
  Resetting is done with a new object (one document) or a new `key` (everything).
- Styling the inside with the css of the page, css modules or Tailwind: use the variables, `::part()` or `css`.
- A row / table component defined inside of the component rendering the diagram.
- Editing `src/wc/` or `src/dbdiagram/` to add logic: they are copies. When a file needs a change (a bug, a
  missing option), patch minimally and tell the user what and why: it belongs upstream, in
  https://github.com/stopsopa/databases.
