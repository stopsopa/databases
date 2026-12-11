# CONTEXT

Quick orientation for an AI agent starting work in this repository. It describes how the project is wired.
The application is `<DbDiagram />`, a component drawing a relational database from JSON, and a demo of it
(see "Application" below).

Repository: https://github.com/stopsopa/databases

## Rules for an AI agent working here

- **Keep this file up to date.** It is the structure information for future AI conversations. Whenever a change
  makes something here stale or adds something a newcomer has to know (new file or directory, new command, new
  prop / event / field of the JSON documents, new convention), update this file in the same piece of work.
- **`src/dbdiagram/` has to be ready, at all times, to be taken to a different project and used right from
  there.** It is important: copying that one directory (plus installing the npm packages it names) has to be
  all it takes. So with every change:
  - everything the component needs lives inside of `src/dbdiagram/`: code, css, files of skills it is built with.
    Nothing in it imports from elsewhere in `src/` or from the root of the repository (no `../` leaving it);
  - it needs no setup outside of itself: no import in `main.tsx`, no global css, no change of `index.html` or
    of a config file. What a file needs, it imports itself;
  - the only things allowed outside are npm packages (now: `react`, `interestfor`). A new one has to be really
    needed, and has to be added to the list in the top comment of `DbDiagram.tsx` and in "Application" below;
  - nothing specific to this repository gets in: the demos (`src/demo/`, `api.ts`, `data/`) use the
    component, never the other way round;
  - check before finishing: `grep -rnE '^import .*"\.\./' src/dbdiagram` prints nothing.
- **No `title` attribute for hints, use the `popover-react-tooltip` skill instead.** Every time you would reach for
  `title="..."` on an element (also `<title>` inside svg), load that skill and build the tooltip the way it says.
  It is already set up, see "Tooltips" below: no `title` attribute is left in `src/dbdiagram/`.

## Stack

| Thing           | Choice                                                                       |
| --------------- | ---------------------------------------------------------------------------- |
| Package manager | **pnpm** (`pnpm-lock.yaml`). Don't use npm or yarn.                          |
| Module system   | ESM everywhere (`"type": "module"` in `package.json`).                       |
| Language        | TypeScript ~6, React 19 (`react-jsx`, no `import React`).                    |
| Bundler         | Vite 8 with `@vitejs/plugin-react` (`vite.config.ts`, no customisation).     |
| Prod server     | Express 5 in `server.ts`, executed directly by node (native type stripping). |
| Node.js         | >= 22.18 required (running `.ts` without flags). Developed on 24.            |
| Formatting      | Prettier 3 (`prettier.config.ts`, `printWidth: 120`).                        |
| Linting         | ESLint 10, flat config (`eslint.config.js`), only `**/*.{ts,tsx}`.           |
| Tests           | None configured yet.                                                         |
| Task runner     | **xx** (`xx.ts`), see below. This is the list of "how things are done here". |

## Layout

Everything lives in the root of the repository, there are no workspaces or sub-packages.

```
index.html            entry of Vite, loads /src/main.tsx
src/
  main.tsx            mounts <Demos /> in #root, in StrictMode
  demo/               demos of the component, see "Demos"
    Demos.tsx         the home page: list of demos + the page of the opened one (#/<slug>)
    disk/DemoDisk.tsx the first demo: loads/saves the JSON files through api.ts
  dbdiagram/          the component, see "Application"
                      popover/ and textarea/ inside: files of skills, copied as they are
data/                 JSON files of the demo, read and written by api.ts
public/               files copied to dist as they are (favicon.svg, icons.svg)
dist/                 output of the build, ignored by git, served by server.ts

server.ts             static server of ./dist for production + api.ts
api.ts                /api/* middleware of the demo, mounted in server.ts and in vite.config.ts
vite.config.ts        Vite config
xx.ts                 menu of project commands (xx tool)
prettier.config.ts    Prettier config
.prettierignore       what Prettier skips
eslint.config.js      ESLint config
tsconfig.json         only references the two below
tsconfig.app.json     browser code: include ["src"], DOM lib, types vite/client
tsconfig.node.json    node code: include ["vite.config.ts", "server.ts", "api.ts"], types node
```

## Application

`src/dbdiagram/` is self-contained and portable: **everything the component needs has to live in this one
directory**, so it can be copied to another project as it is. Outside of it only npm packages are allowed (now:
`react`, `interestfor`). Nothing in it may import from elsewhere in `src/`, and nothing has to be set up in
`main.tsx`. Files of skills the component uses are copied into it too (`popover/`, `textarea/`). Every file starts
with a comment explaining it:

| File             | What it is                                                                                         |
| ---------------- | -------------------------------------------------------------------------------------------------- |
| `schema.ts`      | The spec of the JSON documents (`DbSchema`, `DbPositions`, `DbNotes`) as types + validators.       |
| `layout.ts`      | Pure geometry: cascade layout, bounding corner, lines of relations and the points they are led by. |
| `notes.ts`       | Pure functions for the notes document (`DbNotes`): get, set, rename, prune, used types.            |
| `edit.ts`        | Pure functions for every change of the schema the UI can make.                                     |
| `DbDiagram.tsx`  | The component: canvas, relations, toolbar, history. Props in, `onSchemas`... events out.           |
| `types.ts`       | `DiagramTypes` (the type parameter of the component) and `RowProps` / `TableProps`. Types only.    |
| `TableView.tsx`  | The default function rendering a table (prop `renderTable`).                                       |
| `RowView.tsx`    | The default function rendering a row = a column of a table (prop `renderRow`).                     |
| `parts.tsx`      | Pieces tables and rows are built of: `Tip`, `Tips`, `Editable`, `NoteButton`.                      |
| `tips.ts`        | `TIPS` (texts of shared tooltips) and `hint()`.                                                    |
| `io.ts`          | "Save" / "Load" of the component: the documents as files of the user (separate, zip, combined).    |
| `zip.ts`         | Minimal zip writer and reader for the browser, no dependencies. Used by `io.ts`.                   |
| `icons.tsx`      | `<Icon name="..." />`: inline svg icons of the buttons. No text glyphs (×, ↶...) on buttons.       |
| `NoteDialog.tsx` | The modal dialog a note is written in (+ `NoteDialog.css`), used by `DbDiagram.tsx`.               |
| `NoteView.tsx`   | How a note is shown in the tooltip of its pencil (+ `NoteView.css`): the place to change its look. |
| `DbDiagram.css`  | Its styles, scoped under `.dbd`.                                                                   |

How the component works (details are in the top comment of `DbDiagram.tsx`):

- Three documents in, three events out: `schemas` / `onSchemas`, `positions` / `onPositions`, `notes` /
  `onNotes`. Props take objects (parsed JSON, never the text of it; a string fails the validation), events give
  objects (`DbSchema`, `DbPositions`, `DbNotes`) ready for `JSON.stringify()`. `schemas` (tables, columns,
  relations) is controlled by the parent, the component never keeps its own copy. `positions` and `notes` are
  optional: without them tables are laid out in a cascade / there are no notes, and the component remembers
  them itself.
- Metadata: a table and a column of the schema can carry `meta`, any JSON value of the application. The
  component never reads or validates what is in it, it only carries it through every operation (edits in
  `edit.ts` spread what they don't know), undo, save and load.
- Generic: `<DbDiagram<T> ...>` where `T extends DiagramTypes = { schema: DbSchema; positions: DbPositions;
notes: DbNotes }` (`types.ts`). `DbSchema<TableMeta, ColumnMeta>` types `meta`, and from `T` follow the types of
  the events and of the props of the render functions. Inside, `Canvas` works on the base types and casts back
  to `T` in `emit()` and where the props of rows / tables are built: keep it that way, don't spread casts.
- Rendering of a table and of a row is not in `DbDiagram.tsx`: it is in `TableView.tsx` and `RowView.tsx`, the
  defaults of the props `renderTable` / `renderRow`. They are rendered as components and get `meta`, `onMeta()`,
  the callbacks for every change and `root` (attributes which have to be spread on the outermost element: the
  diagram finds rows and measures tables by them). A custom one has to keep the heights from `layout.ts`.
  The simplest custom one wraps the default and adds children: `src/demo/disk/StarRow.tsx` (demo, outside of the component)
  does it for rows and keeps a star in `meta` of a column. New UI of a row / table goes to these two files.
- `DbNotes.tables[name]` is `{ note?, columns?: { [column]: note } }`, a note is `{ type, note }` (both strings):
  one for a table, one for each column. Written in `<NoteDialog />`, opened by the pencil of a table or of
  a column: `type` is picked from `NOTE_TYPES` in `schema.ts` (`markdown`, `text`; the spec accepts any string),
  the text is a textarea growing with its content. Saving an empty text removes the note.
- "Save" and "Load" in the toolbar are dropdown menus (see "Files of skills"), everything happens in the browser
  (`io.ts`). What is saved is named by the prop `generateName` (a function called on every save, default
  `defaultGenerateName()`: time of saving + `_default_project_name`): one combined JSON `<name>.json`
  (`{ schema, positions, notes }`), a zip `<name>.zip` with `<name>/schema.json`... in it, or separate files in
  a directory `<name>/` (the user picks where, `showDirectoryPicker`; browsers without it download
  `<name>__schema.json`...). Loading recognises the format by content (`readFiles()`), validates, loads nothing
  when anything is wrong, and goes through `apply()` as one undoable operation. Documents which are not in the
  loaded files stay as they are.
- Other props of `<DbDiagram />`: `noteMaxWidth` / `noteMaxHeight` (the biggest size of the tooltip showing
  a note, default 320 / 240, number = px or a css length; passed to the css as `--dbd-note-max-*`), `viewPadding`,
  `className`.
- The order of `columns` in the schema is the order in the table, the grip on the left of a column drags it
  up or down (`moveColumn()` in `edit.ts`).
- Tables and columns are identified by name, there are no ids. Renaming cascades to relations, positions and
  notes, removing drops what belonged to the removed thing from all three documents.
- `DbPositions.tables[name]` is `{ x, y, bezier? }`. `bezier` holds the points the lines of relations are led
  through by hand, kept on the table with the foreign key: `[{ column, to: { table, column }, points: [{ x, y }] }]`,
  absolute canvas coordinates. Points follow a table being dragged (`shiftRoutes()` in `layout.ts`).
- Every change of the documents goes through `apply(schema, positions, notes)` in `DbDiagram.tsx` (null: not
  changed): it validates, records one step of the undo / redo history (kept inside of the component, a snapshot
  of all three documents) and emits. A new operation has to go through it too.
- Heights of the parts of a table are constants in `layout.ts` shared with the css as variables: lines are
  calculated from them, only the width of a table is measured in the DOM.
- A column has `default` (optional, any of string, number, boolean, null), independent from `nullable`.
  `parseDefault()` / `formatDefault()` in `edit.ts` translate between it and the text typed in the UI.

### Demos

The home page (`src/demo/Demos.tsx`, rendered by `main.tsx`) lists the demos, a click opens one under a bar with
a link back. The address is in the hash (`#/`, `#/<slug>`), no router and no setup of the server.

A demo is `src/demo/<directory named after its purpose>/Demo<Name>.tsx`: a default export of a component which
fills its parent. Files only that demo needs (css, custom rows) live in the same directory. To add one: create
the file and add an entry to `DEMOS` in `Demos.tsx` (slug, title, `lazy(() => import(...))`). The home page is
just a list of links, so the title has to say what the demo presents.
Demos import from `src/dbdiagram/`, never the other way round.

| Demo   | Directory        | What it shows                                                                          |
| ------ | ---------------- | -------------------------------------------------------------------------------------- |
| `disk` | `src/demo/disk/` | Documents in files on the disk through `api.ts`, live JSON panel, custom row + `meta`. |

### Files of skills

`src/dbdiagram/popover/` and `src/dbdiagram/textarea/` hold files copied unchanged from skills. They are in `.prettierignore` and in the
ignores of `eslint.config.js`: don't format or edit them, a needed change belongs upstream (tell the user).

| Skill                         | Files                                                                            | Used by                                   |
| ----------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------- |
| `popover-react-tooltip`       | `popover.css`, `popover.js` (+ `.d.ts`), `popover-react.d.ts`, npm `interestfor` | `DbDiagram.tsx`                           |
| `popover-react-dropdown-menu` | `popover.css` (the same file)                                                    | `DbDiagram.tsx` (`.dbd-menu`: Save, Load) |
| `popover-react-modal-dialog`  | `PopoverModal.tsx`, `modal.js` (+ `.d.ts`)                                       | `NoteDialog.tsx`                          |
| `textarea-resize`             | `textareaResize.ts`, `addCss.ts`                                                 | `NoteDialog.tsx`                          |

They are imported by the components which use them, not by `main.tsx`, so the components stay self-contained.
A modal of the skill stays rendered while closed (never `{open && <Modal>}`). A textarea of `textarea-resize` needs
a `data-textareaautoresize` id unique on the page and no `height` in css.

### Tooltips

Hints are tooltips of the `popover-react-tooltip` skill, never the `title` attribute:

- `src/dbdiagram/popover/` holds the files of the skill (`popover.css`, `popover.js`, `popover.d.ts`, `popover-react.d.ts`),
  copied unchanged and listed in `.prettierignore`. The polyfill is the npm package `interestfor`. All three are
  imported by `DbDiagram.tsx` itself (not by `main.tsx`), so the component stays self-contained.
- A `<button>` gets `interestfor={id}`, any other element `{...hint(id)}` (`popoverTarget` + `data-popover-hover`).
  An icon-only button also gets `aria-label`.
- Texts used in many places are in the `TIPS` object in `tips.ts`, rendered once per instance by `<Tips />`
  and shared by id (`tid` + key). Texts of one table (comments, colors) are `<Tip>` elements next to their anchor.
- A tooltip can't be anchored to an svg element. That is why the points of a line and the bar of the selected line
  are html elements placed over the svg (`.dbd-relation-controls`), only the lines themselves are svg.
- Styles of a tooltip: `.dbd-tip` in `DbDiagram.css`. Never set `display` on it (a closed popover would show).

The demo "disk" (`src/demo/disk/DemoDisk.tsx`) keeps the three documents in three files, `data/schema.json`, `data/positions.json`
and `data/notes.json` (the last two don't exist until a table was moved / a note was written), through `api.ts`:
`GET /api/diagram`, `PUT /api/schema`, `PUT /api/positions`, `PUT /api/notes`, `DELETE /api/positions` (env var
`DATA_DIR` moves the directory). `schema.ts` is imported by node too (`api.ts` validates what it
writes), so it has to stay free of DOM and of not erasable syntax.

## Commands (xx)

`xx.ts` in the root is the menu of commands, committed and shared. A human types `xx` (menu) or `xx <name>`.
An agent has no `xx` alias, call the binary (details in the `xx` skill):

```sh
XX="${XX_BIN/#\~/$HOME}"
"$XX" --list                 # what exists
"$XX" --gen "<name>"         # the exact script, nothing is executed
FILE="$("$XX" "<name>" < /dev/null)" && /bin/bash "$FILE"
```

| Command       | What it runs                                              | Notes                                             |
| ------------- | --------------------------------------------------------- | ------------------------------------------------- |
| `help`        | prints link to GitHub and local urls                      |                                                   |
| `dev`         | `vite`                                                    | dev server with HMR, http://localhost:5173        |
| `build`       | `tsc -b` then `vite build`                                | typecheck of both tsconfigs, output in `./dist`   |
| `prod`        | `node server.ts`                                          | serves `./dist`, doesn't build: run `build` first |
| `style:check` | `prettier --config prettier.config.ts --check .`          |                                                   |
| `style:fix`   | `prettier --config prettier.config.ts --write .`          |                                                   |
| `style:list`  | `prettier --config prettier.config.ts --list-different .` |                                                   |

`dev` and `build` pass extra arguments to Vite (`xx dev --port 4000`).

`package.json` scripts (`dev`, `build`, `lint`, `preview`) are what the scaffold came with. `xx` is the primary
interface; ESLint is reachable only as `pnpm lint`, it is not registered in `xx`.

When adding a new way of doing something in the project (test, deploy, generate...), register it in `xx.ts`.
Rules of that file are in the `xx` skill, the important ones: leave everything above `export default` as it is,
keep the list of commands a flat literal object, escape bash variables as `\${x}`.

## Production server (`server.ts`)

- `node server.ts`, no build step and no flags: only erasable TypeScript syntax is allowed in it
  (`erasableSyntaxOnly` in `tsconfig.node.json` guards that, so no `enum`, `namespace`, parameter properties).
- Serves `./dist` with `express.static`, every other GET gets `dist/index.html` (fallback for client side routing).
- Env vars: `PORT` (default `3000`), `HOST` (default `0.0.0.0`).
- Exits with code 1 when `dist/index.html` doesn't exist.
- It is typechecked by `tsc -b` (so by `xx build`), because it is listed in `include` of `tsconfig.node.json`.
  A new node side `.ts` file has to be added to that `include`, otherwise nothing checks it.
- Express 5: wildcard routes need a name (`/{*path}`, not `*`).

## TypeScript rules worth knowing

Both tsconfigs are `noEmit` (tsc only checks, Vite and node do the rest) and share:

- `verbatimModuleSyntax`: types have to be imported with `import type`.
- `allowImportingTsExtensions`: imports carry the real extension (`import Demos from "./demo/Demos.tsx"`). In node code it is
  required, node doesn't guess extensions.
- `erasableSyntaxOnly`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`.

`xx.ts` and `prettier.config.ts` are not part of any tsconfig, so they are not typechecked (`xx.ts` has unused
constants on purpose).

## Formatting

- Config: `prettier.config.ts`, `printWidth: 120`, the rest are defaults of Prettier (double quotes, semicolons),
  `*.svg` is parsed as html.
- `.prettierignore` skips among others `package.json`, `pnpm-lock.yaml`, `vite.config.*`, `/dist/`.
- Run `style:fix` after changing files, `style:check` has to pass.

## Conventions

- Install dependencies with `pnpm add` / `pnpm add -D`, never globally.
- Binaries are called from `./node_modules/.bin/` in `xx.ts`, not through `npx`.
- Config files are TypeScript + ESM where the tool supports it (`*.config.ts`).
- No `.env` handling exists yet; the only env vars in use are `PORT` and `HOST` of `server.ts`.
