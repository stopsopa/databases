---
name: dbdiagram-vanilla
description: <db-diagram> web component (database diagram from JSON) in plain html, loaded from a CDN.
license: GPL-2.0-only
metadata:
  author: stopsopa
  version: "1.0.0"
  website: https://github.com/stopsopa/databases
  created: "2026-12-12 00:28:10"
---

# `<db-diagram>` in a plain html page

A web component drawing a relational database: tables and relations between columns on an infinite canvas,
editable (drag, rename, add, relate, undo, save / load). Driven by three JSON documents: they go in through
properties, every change comes out as an event. Shadow DOM, no framework, no build step, nothing to install.

Live demos, each with the full code in its "How to build it" tab: https://stopsopa.github.io/databases/
Source (every file starts with a comment explaining it): https://github.com/stopsopa/databases/tree/main/src/wc
If this file and the code disagree, the code wins.

For React use the skill `dbdiagram-react` instead.

## 1. Load it

Everything published for pages with no build step is in one directory:

| File                                                     | What it is                                              |
| -------------------------------------------------------- | ------------------------------------------------------- |
| `https://stopsopa.github.io/databases/cdn/db-diagram.js` | the web component: one ES module with everything inside |

Loading it registers the `<db-diagram>` element. Two ways:

```html
<!-- a) something is imported from it: a module script -->
<script type="module">
  import { defaultRenderRow, rowExtra, h } from "https://stopsopa.github.io/databases/cdn/db-diagram.js";

  const diagram = document.querySelector("db-diagram");
</script>

<!-- b) only the tag is needed -->
<script type="module" src="https://stopsopa.github.io/databases/cdn/db-diagram.js"></script>
```

- It is an ES module: the script has to be `type="module"`, a classic `<script src>` doesn't work.
- Module scripts run in the order of the document, after it was parsed: a module script below b) finds the
  element defined.
- A classic script runs BEFORE module scripts, and a property set on a not yet defined element is lost. So
  write `<script type="module">` always, and when it is not sure that the element is defined yet, wait on its
  top level: `await customElements.whenDefined("db-diagram");` (not `.then()`, and not a classic script: a top
  level `await` is a syntax error there).
- To not depend on that address, download the file and serve your own copy: it imports nothing.

The exports: `DbDiagramElement`, `TAG`, `defaultRenderRow`, `rowExtra`, `editable`, `defaultRenderTable`,
`tableExtra`, `defaultRenderNote`, `defaultGenerateName`, `setTip`, `TIPS`, `h`, `s`, `icon`.

## 2. The smallest page

```html
<!doctype html>
<html lang="en">
  <head>
    <extra charset="UTF-8" />
    <style>
      html,
      body {
        height: 100%;
        margin: 0;
      }
    </style>
  </head>
  <body>
    <db-diagram></db-diagram>

    <script type="module">
      import "https://stopsopa.github.io/databases/cdn/db-diagram.js";

      const diagram = document.querySelector("db-diagram");

      // in: objects (what JSON.parse() returns), never JSON text
      diagram.schemas = {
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

      // out: e.detail is the whole document after the change, ready for JSON.stringify()
      diagram.addEventListener("schemas", (e) => console.log(e.detail));
    </script>
  </body>
</html>
```

**The element fills its parent (`width: 100%; height: 100%`), which has to have a size.** A diagram which is
not visible almost always sits in a parent with no height.

## 3. The three documents

Separate on purpose: the structure is worth versioning, positions change on every drag, and the metadata is
everything else somebody wants to remember about a table or a column (a note first of all).
Tables are identified by name, columns by name inside of a table, there are no ids.

```js
// 1. schemas (required): DbSchema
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

// 2. positions (optional): DbPositions. Without it the tables are laid out in a cascade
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

// 3. meta (optional): DbMeta. The metadata of tables and columns: their notes and data of your application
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
- Names of not existing tables / columns in positions and meta are ignored. Renaming a table or a column in
  the UI keeps its positions and its metadata, removing it drops them.

## 4. Properties, events, methods

| Property                        | What                                                                                                |
| ------------------------------- | --------------------------------------------------------------------------------------------------- |
| `schemas`, `positions`, `meta`  | the documents. Setting one replaces that document (the undo history stays)                          |
| `renderRow`, `renderTable`      | functions drawing a row / a table, see "Custom rows and tables"                                     |
| `renderNote`                    | `(note, box) => void`: fills the tooltip of a note. Set it before the documents                     |
| `css`                           | css for the inside of the element: a string, a `CSSStyleSheet` or an array                          |
| `generateName`                  | `() => string`: names what "Save" saves                                                             |
| `viewPadding`                   | default 24 (attribute `view-padding`): the corner of the tables at the start                        |
| `noteMaxWidth`, `noteMaxHeight` | default `"50vw"`, `"none"` = no limit (attributes `note-max-width`, `note-max-height`): number = px |

| Event                          | `e.detail`                                                       |
| ------------------------------ | ---------------------------------------------------------------- |
| `schemas`, `positions`, `meta` | the whole document after a change made in the UI, a plain object |

The events bubble and cross shadow roots. `const off = diagram.on("schemas", (schema) => ...)` is the same with
the document as the argument, it returns the function which unsubscribes.

| Method                                 | What                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------ |
| `undo()`, `redo()`                     | also ctrl/cmd + Z, ctrl/cmd + shift + Z                                  |
| `fit()`                                | the canvas back to the top left corner of the tables                     |
| `save("combined" \| "zip" \| "files")` | downloads the documents: one JSON, a zip, or separate files              |
| `load(files)`                          | `File[]` of what was saved: validated, all or nothing, one undoable step |

The element keeps the documents itself: a change made in the UI is drawn at once and reported through an event.
Typical wiring is to load the three documents from the server, set them, and save each one in its event:

```js
const { schema, positions, meta } = await (await fetch("/api/diagram")).json();
diagram.schemas = schema;
diagram.positions = positions; // undefined is fine
diagram.meta = meta;

for (const name of ["schemas", "positions", "meta"]) {
  diagram.addEventListener(name, (e) =>
    fetch(`/api/${name}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(e.detail),
    }),
  );
}
```

## 5. Styling

The element is a shadow root: the css of the page doesn't reach its inside. What gets in:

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

```js
// 3. any css, injected into the shadow root after the styles of the element (so it wins)
diagram.css = `
  .dbd-table { border-radius: 0; }
  .dbd-relation-line { stroke-dasharray: 6 4; }
`;

// 4. the css in a file of its own and many diagrams on a page: give them all ONE CSSStyleSheet. A string is
//    parsed by every diagram it is given to, a stylesheet once, and the object is shared
const theme = await new CSSStyleSheet().replace(await (await fetch("./theme.css")).text());
diagram.css = theme;
// or, where the browser has CSS module scripts: import theme from "./theme.css" with { type: "css" };
// with a bundler: import text from "./theme.css?inline"; then new CSSStyleSheet() + replaceSync(text)
```

Every one of these as a page of its own: the "Styling" demos of https://stopsopa.github.io/databases/.

Class names: https://github.com/stopsopa/databases/blob/main/src/wc/db-diagram.css. Don't override
`--dbd-header-h`, `--dbd-row-h`, `--dbd-footer-h`, `--dbd-border` nor the heights of rows and headers: the
lines of relations are calculated from them.

## 6. Data of your own + custom rows and tables

The diagram can carry data of your application with every table and every column, in two places. It never reads
or validates it, it carries it through every change, renaming, undo, save and load, and gives it to the function
drawing the table / the row:

| Where                                       | In `props`    | Changed with      | Use it for                                    |
| ------------------------------------------- | ------------- | ----------------- | --------------------------------------------- |
| `extra` of a table / a column, in `schemas` | `props.extra` | `props.onExtra()` | what belongs to the structure of the database |
| `data` of a table / a column, in `meta`     | `props.data`  | `props.onData()`  | everything else (next to the note)            |

`renderRow(props, row)` fills `row`, the element of one row. The diagram creates and owns that element and calls
the function again on every change with the same element: create your content once, then update it.

```js
import { defaultRenderRow, rowExtra, h } from "https://stopsopa.github.io/databases/cdn/db-diagram.js";

// the default row + a star kept in `extra` of the column, in the schema: { name: "email", ..., extra: { starred: true } }
diagram.renderRow = (props, row) => {
  defaultRenderRow(props, row);
  const extra = rowExtra(row); // the place the default row has for additions
  if (!extra) return;
  const starred = props.extra?.starred === true;
  const star = extra.querySelector("button") ?? extra.appendChild(h("button", { type: "button", class: "star" }, "★"));
  star.classList.toggle("on", starred);
  star.setAttribute("aria-label", starred ? "Remove the star" : "Star the column");
  // puts the value in the schema and fires the "schemas" event. undefined removes it.
  // The same in the metadata: props.data, props.onData(), fires the "meta" event
  star.onclick = () => props.onExtra(starred ? undefined : { ...props.extra, starred: true });
};

// what was added lives in the shadow root: its styles go through `css`
diagram.css = `.star { border: 0; background: none; color: var(--dbd-line); } .star.on { color: #e0a100; }`;

diagram.renderRow = undefined; // back to the default row
```

| `props` of `renderRow`             | What                                                                |
| ---------------------------------- | ------------------------------------------------------------------- |
| `table`, `column`, `index`         | the table, the column, its position in the table                    |
| `extra`                            | `column.extra` (schema)                                             |
| `note`, `data`                     | the note of the column and its `data` (meta)                        |
| `sorting`                          | true while the column is being dragged                              |
| `onUpdate(patch)`                  | changes the column, keys set to `undefined` are removed             |
| `onExtra(extra)`, `onData(data)`   | set `extra` / `data`, `undefined` removes it                        |
| `onRemove()`, `onNote()`           | remove the column, open the dialog of the note                      |
| `onStartLink(e)`, `onStartSort(e)` | for `pointerdown` of handles of your own: draw a relation / reorder |

`renderTable(props, table)` works the same way for a table: `defaultRenderTable(props, table)` +
`tableExtra(table)` (the place for additions in the header). Its `props`: `table`, `extra`, `note`,
`data`, `at`, `dragging`, `palette`, `rows` (the element with the rows: a table of your own has to put it
inside), `onRename(name)`, `onColor(color)`, `onExtra(extra)`, `onData(data)`, `onRemove()`, `onAddColumn()`,
`onNote()`.

Every `on...()` is one operation of the diagram: validated, undoable, reported through the event.

`h(tag, attributes, ...children)` creates an html element (`class`, `style`, `on<event>`, anything else an
attribute), `s()` the same for svg, `icon(name)` an svg icon of the diagram, `setTip(element, "text")` gives an
element a tooltip in the style of the diagram (never use the `title` attribute inside of it).

## 7. With a bundler and TypeScript

`db-diagram.js` is the directory `src/wc/` of the repository built into one file. In a project with a bundler
(Vite) take the directory itself, it is made to be copied and it comes with the types:

```sh
npx degit stopsopa/databases/src/wc src/wc
npm install interestfor   # the one package it needs: the polyfill of its tooltips outside of Chrome / Edge
```

```ts
import { defaultRenderRow, rowExtra, h } from "./wc/index.ts"; // registers <db-diagram>
import type { DbDiagramElement, DbSchema, DbPositions, DbMeta, RowRenderer } from "./wc/index.ts";

// optional: the types of your data. DbSchema<extra of a table, extra of a column>,
// DbMeta<data of a table, data of a column>
type Mine = {
  schema: DbSchema<undefined, { starred?: boolean }>;
  positions: DbPositions;
  meta: DbMeta<undefined, { color?: string }>;
};

const diagram = document.querySelector<DbDiagramElement<Mine>>("db-diagram")!;
const starRow: RowRenderer<Mine> = (props, row) => {
  /* props.extra and props.data are typed */
};
```

Needs `"allowImportingTsExtensions": true` (the imports carry `.ts`) and a bundler giving the text of a css file
for an import ending with `?inline` (Vite does). The validators (`validateSchema()`, `assertSchema()`... of
`./wc/schema.ts`) are available this way, the file from the CDN doesn't export them.

## 8. Mistakes to avoid

- JSON text given to a property: it takes objects, `JSON.parse()` first.
- A parent with no height: nothing is visible.
- A classic `<script>` touching the element before it is defined: use a module script, with
  `await customElements.whenDefined("db-diagram")` when the order is not sure.
- Styling the inside from the css of the page: use the variables, `::part()` or the `css` property.
- A `renderRow` creating its content again on every call: an input in it loses the focus on every change.
- A file of the component needs a change (a bug, a missing option): tell the user what and why, it belongs
  upstream, in `src/wc/` of https://github.com/stopsopa/databases.
