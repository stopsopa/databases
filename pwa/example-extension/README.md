# Example project of the DbDiagram app

A project of the app is **a directory**: the JSON files of a diagram, a `project.json` saying where they are, and
(optionally) files extending the diagram. This directory is a complete one. It shows a small schema and a small
extension, to show the way:

- **A mark "PII"** (personal data) of a column: a button in its row, seen when it is set and faintly while the
  row is hovered. A click turns it on and off. It is kept with the column in `schema.json` (`extra.pii`).

What the app gives to every project, this one too, with no extension needed:

- **Colors.** A row can be given a color: hover it, the color button is in the menu shown on the right of the
  table, after "write a note". It opens the palette: no color, every color already used in the project (by a row
  or by a header of a table), and any other color. The dot in a header of a table opens the same colors. The
  color of a row is kept in `meta.json` (`data.color` of the column).
- **Notes in markdown.** The tooltip of a note shows it rendered (by
  [`<zero-md>`](https://zerodevx.github.io/zero-md/)). The pencil opens a dialog taking most of the window, with
  two tabs: "Markdown" (a textarea growing with its text, the one it opens on) and "Preview" (the note rendered). `<zero-md>` and the
  tabs are loaded from their CDNs when first needed: with no network the tooltip shows the text as it is and the
  pencil opens the plain dialog of the diagram.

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
  schema.json           the structure: tables, columns, relations, and what the extension keeps (the marks)
  positions.json        where each table is
  meta.json             notes and the colors of rows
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
  "name": "Example: with an extension",
  "color": "#e08a00",
  "variant": "compact",
  "documents": {
    "schema": { "file": "data/schema.json", "save": "auto" },
    "positions": { "file": "data/positions.json", "save": "auto" },
    "meta": { "file": "data/meta.json", "save": "auto" }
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
  saved asks first. Here all three are `auto`: change `save` of one to `manual` ("Edit") to see the other.
- The files are watched. Edit `data/schema.json` in your editor (or `git checkout` another branch): the diagram
  follows at once. When a file changes while its document has changes not saved, the app asks which one to keep.

## The extension

### `extension/types.ts`: what the project keeps

The diagram has two places for data of your own, both carried through every change, renaming, undo and saving:

- `extra` of a table / a column **in the schema**: `DbSchema<extra of a table, extra of a column>`
- `data` of a table / a column **in the metadata**: `DbMeta<data of a table, data of a column>`

This example keeps a mark with a column, in the schema:

```ts
import type { DbMeta, DbPositions, DbSchema } from "db-diagram";

export type ColumnExtra = { pii?: boolean };

export type Types = { schema: DbSchema<undefined, ColumnExtra>; positions: DbPositions; meta: DbMeta };
```

Only types live here. Nothing of this file runs.

One key is taken: the app keeps the color of a row in `color` of the `data` of its column. So `data` of a column
of your own is an object, with your keys next to that one.

### `extension/view.ts`: how it is drawn

The app uses what this file exports, all optional:

| Export        | What                                                         |
| ------------- | ------------------------------------------------------------ |
| `renderRow`   | `(props, row) => void`: draws one row (a column of a table). |
| `renderTable` | `(props, table) => void`: draws one table.                   |
| `renderNote`  | `(note, box) => void`: fills the tooltip of a note.          |
| `css`         | A string of css for the diagram, added after the css file.   |

The usual way is to call the default one and add to it. All of `view.ts` of this example:

```ts
import { defaultRenderRow, h, rowExtra, setTip } from "db-diagram";
import type { RowRenderer } from "db-diagram";
import type { Types } from "./types.ts";

const marks = new WeakMap<HTMLElement, HTMLButtonElement>();

export const renderRow: RowRenderer<Types> = (props, row) => {
  defaultRenderRow(props, row); // 1. the row as it is without an extension
  const extra = rowExtra(row); // the place it has for additions
  if (!extra) return;

  let mark = marks.get(extra); // 2. your elements, created once
  if (!mark) {
    mark = h("button", { type: "button", class: "pii" }, "PII");
    extra.append(mark);
    marks.set(extra, mark);
  }

  const on = props.extra?.pii === true; // 3. on every call: their look and what they do
  mark.classList.toggle("on", on); // props.extra is typed by Types: { pii?: boolean } | undefined
  setTip(mark, on ? "Personal data. Click to remove the mark" : "Mark as personal data");
  mark.onclick = () => {
    const rest = { ...props.extra };
    if (on) delete rest.pii;
    else rest.pii = true;
    // changes the schema: the app saves schema.json (or marks it as not saved)
    props.onExtra(Object.keys(rest).length ? rest : undefined);
  };
};
```

The function is called again on every change with the same element, so create things once and then only update
them. `props.data` / `props.onData()` are the same for the metadata.

**The default ones are the ones of the app**: `defaultRenderRow`, `defaultRenderTable` and `defaultRenderNote`
imported from `"db-diagram"` draw what the app draws in a project with no extension (the colors, the notes in
markdown). So adding to them keeps all of it, and not calling them is how to replace it. Everything the component exports is importable from `"db-diagram"`: `defaultRenderRow`,
`rowExtra`, `editable`, `defaultRenderTable`, `tableExtra`, `defaultRenderNote`, `setTip`, `h`, `s`, `icon`, and
all its types.

Replacing a dialog of the diagram: `props.onNote()` opens the dialog of a note, `props.onNote(note)` sets the note
with no dialog (`null` removes it). So a row or a table given another `onNote` opens whatever you build, and
that saves with the original one (the app does it this way for its dialog of a note in markdown):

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

An owner of a table (a team), kept in the metadata this time:

1. `types.ts`: `meta: DbMeta<{ owner?: string }>` in `Types`.
2. `view.ts`: export `renderTable`, call `defaultRenderTable(props, table)`, create a `<span>` in
   `tableExtra(table)` once, and on every call set its text from `props.data?.owner` and
   `span.ondblclick = () => props.onData({ ...props.data, owner: prompt("Owner") || undefined })`.
3. `theme.css`: the look of the span.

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
