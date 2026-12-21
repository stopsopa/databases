# Example project of the DbDiagram app

A project of the app is **a directory**: the JSON files of a diagram, a `project.json` saying where they are, and
(optionally) files extending the diagram. This directory is a complete one. It shows a small schema and an
extension: colors picked from one palette of the project, so a color used once is one click away everywhere.

- **A row** can be given a color, kept with its column. Hover a row: its color button is in the menu shown on the
  right of the table, after "write a note". It opens the palette: no color, every color already used in the
  project (by a row or by a header of a table), and any other color.
- **A header of a table**: the dot in it opens the palette the diagram has by itself (the colors of the tables).
  Here it offers the colors of the rows too.

- **Notes** are markdown. The tooltip of a note shows it rendered (by
  [`<zero-md>`](https://zerodevx.github.io/zero-md/)). The pencil opens a dialog of the extension in place of the
  one of the diagram, taking most of the window, with two tabs: "Preview" (the note rendered) and "Markdown"
  (a textarea growing with its text). `<zero-md>` and the tabs are loaded from their CDNs when first needed: with
  no network the tooltip shows the text as it is and the pencil opens the dialog of the diagram.

A plain project with no extension: [../example-plain/](../example-plain/).

## 1. Install the app

1. Open https://stopsopa.github.io/databases/pwa/ in **Chrome** (or Edge). Other browsers can't work with
   directories of the disk.
2. Click the "Install" icon on the right of the address bar (or menu ⋮, "Cast, save and share", "Install page as
   app"). The app gets a window and an icon of its own and starts with no network.

Installing is optional: the page works the same in a tab, and remembers the projects either way.

## 2. Get this directory into the app

Any of the two:

- On the dashboard press **"Create the example with an extension in a directory..."** and pick an empty directory: the files below
  are written there and the project opens.
- Or copy this directory (`npx degit stopsopa/databases/pwa/example-extension my-diagram`), press **"Add a directory"** and
  pick it. A directory with a `project.json` is added as it is.

The browser asks to allow reading and writing the directory. Choose "Allow on every visit" and it won't ask again.
The project stays on the dashboard from then on.

## What is in it

```
project.json            the setup of the project: everything below is found through it
data/
  schema.json           the structure: tables, columns, relations
  positions.json        where each table is
  meta.json             notes, and the data the extension keeps (the colors)
extension/
  types.ts              the types of what this project keeps with tables and columns
  view.ts               how this project draws a row
  theme.css             css of the diagram
tsconfig.json, css.d.ts only for the editor, see "Types in the editor"
```

When the project is opened the app writes `extension/types.js` and `extension/view.js` next to the `.ts` files.
They are generated: don't edit them (commit them or ignore them, as you like).

## `project.json`

```json
{
  "version": 1,
  "name": "Example: colors of columns",
  "color": "#2e7d32",
  "variant": "compact",
  "documents": {
    "schema": { "file": "data/schema.json", "save": "auto" },
    "positions": { "file": "data/positions.json", "save": "auto" },
    "meta": { "file": "data/meta.json", "save": "manual" }
  },
  "extension": {
    "types": "extension/types.ts",
    "view": "extension/view.ts",
    "css": "extension/theme.css"
  }
}
```

| Field       | What                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------- |
| `name`      | Shown in the header of the project and on the dashboard.                                                |
| `color`     | The color of the project in the app, to tell projects apart.                                            |
| `variant`   | The look of the diagram: `compact` or `comfortable`.                                                    |
| `documents` | Where each of the three documents is kept and how it is saved: `auto` (after every change) or `manual`. |
| `extension` | Optional, each of its three files too.                                                                  |

Every path is relative to `project.json` and can't leave its directory (no `..`): a page gets access to the
directory you picked and to nothing above it. All of it can be edited in the app ("Edit"), or here: the app
watches the file.

The whole setup is in this file, so moving a project to another machine is copying the directory and adding it.

## Saving and watching

- A document saved `auto` is written a moment after every change. A `manual` one is marked "not saved" on its
  button in the header until you press it, or "Save all" (ctrl / cmd + S). Closing the window with something not
  saved asks first. In this example `meta.json` is `manual`, to show both.
- The files are watched. Edit `data/schema.json` in your editor (or `git checkout` another branch): the diagram
  follows at once. When a file changes while its document has changes not saved, the app asks which one to keep.

## The extension

### `extension/types.ts`: what the project keeps

The diagram has two places for data of your own, both carried through every change, renaming, undo and saving:

- `extra` of a table / a column **in the schema**: `DbSchema<extra of a table, extra of a column>`
- `data` of a table / a column **in the metadata**: `DbMeta<data of a table, data of a column>`

This example keeps a color with a column, in the metadata:

```ts
import type { DbMeta, DbPositions, DbSchema } from "db-diagram";

export type ColumnData = { color?: string };

export type Types = { schema: DbSchema; positions: DbPositions; meta: DbMeta<undefined, ColumnData> };
```

Only types live here. Nothing of this file runs.

### `extension/view.ts`: how it is drawn

The app uses what this file exports, all optional:

| Export        | What                                                         |
| ------------- | ------------------------------------------------------------ |
| `renderRow`   | `(props, row) => void`: draws one row (a column of a table). |
| `renderTable` | `(props, table) => void`: draws one table.                   |
| `renderNote`  | `(note, box) => void`: fills the tooltip of a note.          |
| `css`         | A string of css for the diagram, added after the css file.   |

The usual way is to call the default one and add to it:

```ts
import { defaultRenderRow, h, rowExtra } from "db-diagram";
import type { RowRenderer } from "db-diagram";
import type { Types } from "./types.ts";

export const renderRow: RowRenderer<Types> = (props, row) => {
  defaultRenderRow(props, row); // the row as it is without an extension
  const extra = rowExtra(row); // the place it has for additions
  // ... create your elements in `extra` once, update them on every call ...
  // props.data          typed by Types: { color?: string } | undefined
  // props.onData(...)   changes it: the app saves meta.json (or marks it as not saved)
};
```

The function is called again on every change with the same element, so create things once and then only update
them (see `view.ts`). Everything the component exports is importable from `"db-diagram"`: `defaultRenderRow`,
`rowExtra`, `editable`, `defaultRenderTable`, `tableExtra`, `defaultRenderNote`, `setTip`, `h`, `s`, `icon`, and
all its types.

Replacing a dialog of the diagram: `props.onNote()` opens the dialog of a note, `props.onNote(note)` sets the note
with no dialog (`null` removes it). So a row or a table given another `onNote` opens whatever you build, and
that saves with the original one. `view.ts` does it for both:

```ts
defaultRenderRow({ ...props, onNote: (note) => (note === undefined ? myDialog(props) : props.onNote(note)) }, row);
```

A dialog of your own is best put in the page (`document.body`), not in the diagram: libraries usually work only
on what the page can see. Then its css is not `theme.css` (that one goes into the diagram) but a `<style>` the
view adds to the page.

### `extension/theme.css`

The diagram is a shadow root, so css of a page doesn't reach it. This file does. Use it for what `view.ts` adds
and for the look of the diagram itself (the `--dbd-*` variables and classes of
[db-diagram.css](https://github.com/stopsopa/databases/blob/main/src/wc/db-diagram.css)).

### Adding something new: an example

A "personal data" mark on a column, kept in the schema this time:

1. `types.ts`: `schema: DbSchema<undefined, { pii?: boolean }>` in `Types`.
2. `view.ts`, in `renderRow`: create a `<button>` in `extra` once, and on every call set
   `button.onclick = () => props.onExtra({ ...props.extra, pii: !props.extra?.pii })` and its look from
   `props.extra?.pii`.
3. `theme.css`: the look of the button.

Save the files: the app transpiles them and draws the diagram again by itself. Changes not saved survive that,
the history of undo doesn't.

### Limits

- Only TypeScript whose types can simply be removed: no `enum`, no `namespace`, no parameter properties.
- `view.ts` is one file at runtime: `import type` from other files is fine (it is removed), importing code from
  another file of the directory is not supported. Bundle it into one file if you need more.
- These files are code and run inside of the app, with access to what the app has access to. Open projects you
  trust.
- An error in a file is shown in a bar under the header, and the diagram runs with the default rendering.

## Types in the editor

The app needs nothing but the files above. For your editor to check `types.ts` and `view.ts`, copy the sources of
the component next to them (they are only read by the editor, `.gitignore` here leaves them out):

```sh
npx degit stopsopa/databases/src/wc wc
npm install --no-save interestfor typescript
```

`tsconfig.json` of this directory maps the name `"db-diagram"` to `./wc/index.ts`.
