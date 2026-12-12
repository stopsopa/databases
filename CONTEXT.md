# CONTEXT

Quick orientation for an AI agent starting work in this repository. It describes how the project is wired.
The application is `<DbDiagram />`, a component drawing a relational database from JSON, and a demo of it
(see "Application" below).

Repository: https://github.com/stopsopa/databases

## Rules for an AI agent working here

- **Keep this file up to date.** It is the structure information for future AI conversations. Whenever a change
  makes something here stale or adds something a newcomer has to know (new file or directory, new command, new
  prop / event / field of the JSON documents, new convention), update this file in the same piece of work.
- **`src/wc/` has to be ready, at all times, to be taken to a different project and used right from there.**
  It is the web component `<db-diagram>`, the thing everything else here is built on. Copying that one directory
  has to be all it takes. So with every change:
  - everything it needs lives inside of `src/wc/`: code, css, files of skills it is built with. Nothing in it
    imports from elsewhere in `src/` or from the root of the repository (no `../` leaving it);
  - no framework (no React) and one npm package only, `interestfor` (the polyfill the tooltip skill requires).
    If another ever becomes really needed, name it in the top comment of `src/wc/index.ts` and in
    "Application" below;
  - it needs no setup outside of itself: no global css, no change of `index.html` or of a config file.
    Importing `src/wc/index.ts` registers the element, what a file needs it imports itself;
  - nothing specific to this repository gets in: the demos (`src/demo/`, `api.ts`, `data/`) and the React
    wrapper (`src/dbdiagram/`) use it, never the other way round;
  - check before finishing: `grep -rnE '^import .*"\.\./' src/wc` prints nothing.
- **`src/dbdiagram/` is the React wrapper of it and has to stay thin and portable too**: taken together with
  `src/wc/` (placed next to each other) it has to work in another project. It imports only from `../wc/`, `react`
  and `react-dom`. No logic of the diagram goes there: a new feature is built in `src/wc/` and, when it has
  an interface, exposed by the wrapper as a prop.
- **No `title` attribute for hints** (also no `<title>` inside svg). In `src/wc/` a hint is `setTip(element, text)`
  of `tips.ts`, which writes the markup of the `popover-vanilla-tooltip` skill (see "Tooltips" below). In React
  code outside of the diagram use the `popover-react-tooltip` skill.
- **Components of the user's skills are used, not rewritten.** In `src/wc/`: tooltips = `popover-vanilla-tooltip`,
  the modal dialog = `popover-vanilla-modal-dialog`, the growing textarea = `textarea-resize`, dropdown menus =
  native `popovertarget` + `popover.css`. Never write an own replacement of one of them (the user rejected that
  on 2026-12-11). When a file of a skill can't do something (it happened with shadow DOM), patch the copy in the
  project minimally, mark every change with `PATCH(...)`, and tell the user what belongs upstream.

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
index.html            the home page (list of demos), loads /src/main.tsx
disk/ wc/ colors/     index.html of each demo: a static page of its own, see "Demos"
src/
  main.tsx            mounts <Demos demo={data-demo of #root} /> in #root, in StrictMode
  demo/               demos of the component, see "Demos"
    Demos.tsx         the list of demos (home page) + the frame of the page of one demo
    files.ts          load / save of the JSON documents: api.ts, or the bundled copy on a static host
    disk/DemoDisk.tsx the first demo: loads/saves the JSON files through api.ts
    wc/DemoWc.tsx     the web component used directly, with plain DOM
    colors/           the web component with an extended type and a custom row
    split/            Split.tsx: the layout of every demo (diagram | draggable bar | JSON in tabs)
    tabs/             Tabs.tsx + css of the vanilla-tabs skill, used by split/
  wc/                 the web component <db-diagram>: the whole diagram, see "Application"
                      popover/ inside: files of skills, copied as they are
  dbdiagram/          the React component <DbDiagram />: a thin wrapper of src/wc/
data/                 JSON files of the demo, read and written by api.ts, bundled into the build too
public/               files copied to dist as they are (favicon.svg, icons.svg, .nojekyll for GitHub Pages)
dist/                 output of the build, ignored by git: static pages, served by server.ts or any static host

server.ts             static server of ./dist for production + api.ts
api.ts                /api/* middleware of the demo, mounted in server.ts and in vite.config.ts
vite.config.ts        Vite config: base "./", the list of pages of the build (DEMOS), api.ts in the dev server
xx.ts                 menu of project commands (xx tool)
prettier.config.ts    Prettier config
.prettierignore       what Prettier skips
eslint.config.js      ESLint config
tsconfig.json         only references the two below
tsconfig.app.json     browser code: include ["src"], DOM lib, types vite/client
tsconfig.node.json    node code: include ["vite.config.ts", "server.ts", "api.ts"], types node
```

## Application

The diagram is a **web component**, `<db-diagram>`, in `src/wc/`: a custom element with a shadow root, written
in plain TypeScript with no framework (one npm package: the `interestfor` polyfill). The React component `<DbDiagram />` in
`src/dbdiagram/` is a thin wrapper of it. Every file starts with a comment explaining it.

`src/wc/` (portable on its own):

| File                    | What it is                                                                                         |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| `index.ts`              | The entry: importing it registers `<db-diagram>` and exports everything a page needs.              |
| `db-diagram.ts`         | The element (`DbDiagramElement`): properties, events, canvas, relations, toolbar, history.         |
| `db-diagram.css`        | All its styles, adopted into the shadow root (imported as text: `?inline`).                        |
| `types.ts`              | `DiagramTypes` (the type parameter), `RowProps` / `TableProps`, `RowRenderer` / `TableRenderer`.   |
| `table.ts`              | `defaultRenderTable()`: the default function drawing a table, `tableExtra()`.                      |
| `row.ts`                | `defaultRenderRow()`: the default function drawing a row, `rowExtra()`, `editable()`.              |
| `note.ts`               | `defaultRenderNote()` (a note in its tooltip) and the modal dialog a note is written in.           |
| `tips.ts`               | `TIPS` (texts) and `setTip()`: writes the markup of the tooltip skill for an element.              |
| `icons.ts`              | `icon(name)`: inline svg icons of the buttons. No text glyphs (×, ↶...) on buttons.                |
| `dom.ts`                | `h()` / `s()` to create html / svg elements, `keyed()` to keep a list of children in sync.         |
| `schema.ts`             | The spec of the JSON documents (`DbSchema`, `DbPositions`, `DbNotes`) as types + validators.       |
| `layout.ts`             | Pure geometry: cascade layout, bounding corner, lines of relations and the points they are led by. |
| `notes.ts`              | Pure functions for the notes document (`DbNotes`): get, set, rename, prune.                        |
| `edit.ts`               | Pure functions for every change of the schema the UI can make.                                     |
| `io.ts`, `zip.ts`       | "Save" / "Load": the documents as files of the user (separate, zip, combined), a minimal zip.      |
| `react.d.ts`            | Declares the `<db-diagram>` tag for JSX. Types only, projects without React can delete it.         |
| `popover/`, `textarea/` | Files of skills, see "Files of skills".                                                            |

`src/dbdiagram/` (needs `src/wc/` next to it, `react`, `react-dom`):

| File            | What it is                                                                                           |
| --------------- | ---------------------------------------------------------------------------------------------------- |
| `DbDiagram.tsx` | `<DbDiagram />`: props to properties of the element, its events to callbacks, portals for renderers. |
| `types.ts`      | The types of the web component + `element` / `children` in the props of React renderers.             |
| `RowView.tsx`   | `<RowView />`: the default row for a React custom row to wrap (calls `defaultRenderRow`).            |
| `TableView.tsx` | `<TableView />`: the same for a table.                                                               |

The interface of the element (details: top comment of `src/wc/db-diagram.ts`):

| What                | Web component                                                       | React wrapper                         |
| ------------------- | ------------------------------------------------------------------- | ------------------------------------- |
| documents in        | properties `schemas`, `positions`, `notes` (objects, not JSON text) | props of the same names               |
| documents out       | events `schemas`, `positions`, `notes` (`e.detail`), or `el.on()`   | `onSchemas`, `onPositions`, `onNotes` |
| custom table / row  | properties `renderTable`, `renderRow`: `(props, element) => void`   | the same props, React components      |
| custom note tooltip | property `renderNote`: `(note, box) => void`                        | prop `renderNote`                     |
| custom css          | property `css` (string / `CSSStyleSheet` / array), `--dbd-*`, parts | prop `css`                            |
| options             | `generateName`, `viewPadding`, `noteMaxWidth`, `noteMaxHeight`      | props of the same names               |
| methods             | `undo()`, `redo()`, `fit()`, `save(format)`, `load(files)`          | not exposed                           |

How it works:

- The element keeps the three documents itself. A change made in the UI updates them, redraws and fires the
  event of each document which changed. Setting a property replaces that document. The React wrapper gives
  a prop to the element only when it changed by identity: passing back what a callback gave is a no-op, and
  a prop left undefined never resets what the user did.
- Everything is validated (`schema.ts`): invalid input shows the list of problems instead of the diagram, a
  change which would break the schema is refused with a message.
- Shadow DOM: the css of the page doesn't reach the inside and the other way round. Styling from outside:
  `--dbd-*` variables on the element, `::part(table | header | row | toolbar)`, and the `css` property, which
  is also how what a custom row / table adds gets styled.
- No framework inside. `render()` of the element runs after every change (batched in a microtask) and updates
  the DOM in place: `keyed()` keeps the elements of tables, rows and relations, their content is updated, not
  rebuilt (so an input being edited or a hovered element survives a redraw). Listeners are added once and read
  the current props from a `WeakMap`.
- Rendering of a table and of a row: the diagram creates and owns the element of each table and row (class,
  `data-*`, position) and calls `renderTable(props, element)` / `renderRow(props, element)` to fill it, again
  on every change with the same element. Defaults: `table.ts`, `row.ts`. A custom one usually calls the default
  and adds to `tableExtra(el)` / `rowExtra(el)`. The heights from `layout.ts` have to be kept. In React the
  wrapper turns these calls into portals rendering the given component into that element.
- Metadata: a table and a column of the schema can carry `meta`, any JSON value of the application. The
  diagram never reads or validates what is in it, it carries it through every operation (edits in `edit.ts`
  spread what they don't know), undo, save and load. Renderers get `meta` and `onMeta()`.
- Generic: `DbDiagramElement<T>` / `<DbDiagram<T>>` where `T extends DiagramTypes = { schema: DbSchema;
positions: DbPositions; notes: DbNotes }`. `DbSchema<TableMeta, ColumnMeta>` types `meta`, and from `T` follow
  the types of the events and of the props of the renderers. Inside, the element works on the base types.
- Every change of the documents goes through `change(schema, positions, notes)` in `db-diagram.ts` (null: not
  changed): it validates, records one step of the undo / redo history (a snapshot of all three documents) and
  fires the events. A new operation has to go through it too.
- Tables and columns are identified by name, there are no ids. Renaming cascades to relations, positions and
  notes, removing drops what belonged to the removed thing from all three documents.
- `DbPositions.tables[name]` is `{ x, y, bezier? }`. `bezier` holds the points the lines of relations are led
  through by hand, kept on the table with the foreign key: `[{ column, to: { table, column }, points: [{ x, y }] }]`,
  absolute canvas coordinates. Points follow a table being dragged (`shiftRoutes()` in `layout.ts`).
- `DbNotes.tables[name]` is `{ note?, columns?: { [column]: note } }`, a note is `{ type, note }` (both strings).
  Written in the modal dialog of `note.ts`: `type` is picked from `NOTE_TYPES` in `schema.ts` (`markdown`,
  `text`; the spec accepts any string). Saving an empty text removes the note.
- A column has `default` (optional, any of string, number, boolean, null), independent from `nullable`.
  `parseDefault()` / `formatDefault()` in `edit.ts` translate between it and the text typed in the UI.
- The order of `columns` in the schema is the order in the table, the grip on the left of a column drags it.
- "Save" and "Load" (`io.ts`): what is saved is named by `generateName()` (default: time of saving +
  `_default_project_name`): one combined JSON `<name>.json`, a zip `<name>.zip` with `<name>/schema.json`... in
  it, or separate files in a directory `<name>/` (the user picks where, `showDirectoryPicker`; browsers without
  it download `<name>__schema.json`...). Loading recognises the format by content, validates, loads nothing
  when anything is wrong, and is one undoable operation.
- Heights of the parts of a table are constants in `layout.ts` given to the css as variables: lines are
  calculated from them, only the width of a table is measured in the DOM.

### Demos

Every page is a static html file (multi page build of Vite), there is no router and nothing in the hash:

| Address    | File                | What                                                       |
| ---------- | ------------------- | ---------------------------------------------------------- |
| `/`        | `index.html`        | `<div id="root">`: the list of demos                       |
| `/<slug>/` | `<slug>/index.html` | `<div id="root" data-demo="<slug>">`: the page of one demo |

All of them load `src/main.tsx`, which gives `data-demo` to `<Demos />` (`src/demo/Demos.tsx`): it renders the
list, or the demo under a bar with a link back. Links between pages are relative (`<slug>/`, `../`) and
`base: "./"` in `vite.config.ts` makes every address in the build relative, so `./dist` works from any directory
of any static host with no configuration: GitHub Pages (`https://<user>.github.io/<repository>/`) included,
`public/.nojekyll` is there for it. Never write an absolute address (`/something`) of a page or an asset in `src/`.

A demo is `src/demo/<directory named after its purpose>/Demo<Name>.tsx`: a default export of a component which
fills its parent. Files only that demo needs (css, custom rows) live in the same directory. To add one:

1. create the file and add an entry to `DEMOS` in `Demos.tsx` (slug, title, `lazy(() => import(...))`). The home
   page is just a list of links, so the title has to say what the demo presents;
2. create its page: copy `disk/index.html` to `<slug>/index.html`, change `data-demo` and `<title>`;
3. add the slug to `DEMOS` in `vite.config.ts` (the pages of the build).

Every demo presents the diagram and its JSON documents the same way, with `src/demo/split/` (below), and keeps
the documents through `src/demo/files.ts` (below): a new one does too.
Demos import from `src/dbdiagram/` and `src/wc/`, never the other way round.

| Demo     | Directory          | What it shows                                                                                                  |
| -------- | ------------------ | -------------------------------------------------------------------------------------------------------------- |
| `disk`   | `src/demo/disk/`   | The React component: documents in files on the disk (`api.ts`), editable JSON in the tabs, a React custom row. |
| `wc`     | `src/demo/wc/`     | The web component used with plain DOM: properties, events, `renderRow`, `css`.                                 |
| `colors` | `src/demo/colors/` | The web component with an extended type: `meta.color` of a column, a custom row with a color picker.           |

`src/demo/split/` is the layout all of them share: `<Split panel={...}>diagram</Split>` (`Split.tsx`, `Split.css`)
puts the diagram in a frame on the left, the panel on the right and a vertical bar between them, dragged left and
right to resize the panel (no panel given: the diagram takes all the room). The panel is `<Tabs>`:
`<JsonTabs documents={...} />` of the same file shows the three documents read only, each in its tab (`wc`,
`colors`), `disk` gives its own tabs with a textarea in each (a dot in the label marks a text which is not valid).
`pretty.ts` is the JSON to text function they share.

`src/demo/tabs/` holds `Tabs.tsx` + `vanilla-tabs.css` of the `vanilla-tabs` skill (React mode, copied with
a comment on the top, in the ignores of Prettier and ESLint): tabs for demo pages only, never for `src/wc/`.
They are rendered inside of the panel of `<Split>`, which also imports the css.

### Files of skills

`src/wc/popover/` and `src/wc/textarea/` hold files of skills. They are in `.prettierignore` and in the ignores
of `eslint.config.js`: don't format them, and don't edit them beyond the patches described here.

| Skill                           | Files in the project                      | Used for                                   | State   |
| ------------------------------- | ----------------------------------------- | ------------------------------------------ | ------- |
| `popover-vanilla-tooltip`       | `popover/popover.css`                     | placement of tooltips and of the menus     | as is   |
| `popover-vanilla-tooltip`       | `popover/popover.ts`, npm `interestfor`   | tooltips (`tips.ts`)                       | PATCHED |
| `popover-vanilla-modal-dialog`  | `popover/modal.js` (+ `.d.ts`)            | `<popover-modal>`, the dialog of a note    | as is   |
| `textarea-resize`               | `textarea/textareaResize.ts`, `addCss.ts` | the textarea of a note grows with its text | PATCHED |
| `popover-vanilla-dropdown-menu` | `popover/popover.css` (the same file)     | Save / Load menus, native `popovertarget`  | as is   |

The patches exist because the diagram lives in a shadow root and the two scripts only knew `document`. Each
change is marked `PATCH(shadow-dom)` and described at the top of the file. They belong upstream:

- `popover.ts`: the popover is looked up in the tree of the invoker (`getRootNode()`), and a new export
  `bindPopover(root)` adds the listeners to a shadow root too (`bindTooltips()` in `tips.ts` calls it).
- `textareaResize.ts` + `addCss.ts`: the style and the check of the id use the tree of the textarea, the
  `input` listener reads `composedPath()`, and a new export `watchTextareaAutoResizeIn(root)` watches a shadow
  root (`note.ts` calls it).

When the skills get these changes upstream, replace the copies with the new files and delete the patches.

### Tooltips

Never the `title` attribute. In `src/wc/` tooltips are the ones of the `popover-vanilla-tooltip` skill:

- `setTip(element, "text")` (or `{ note }` for a note, `null` to remove) only writes the markup of the skill:
  a `<button>` gets `interestfor="id"`, any other element `popovertarget="id" data-popover-hover`, and the
  tooltip is a `<span id popover="hint" data-popover class="top dbd-tip">`. Showing and hiding is done by the
  browser / the `interestfor` polyfill (buttons) and by `popover/popover.ts` (everything else).
- Texts used in many places are in `TIPS`: one tooltip element of each per diagram (`sharedTips()`, ids
  `tip-<key>`; ids are per shadow root, no prefix needed). Any other content (a comment, a note, a color) gets
  a tooltip of its own, kept inside of the element it belongs to.
- An icon-only button also gets `aria-label`.
- A tooltip can't be anchored to an svg element. That is why the points of a line and the bar of the selected
  line are html elements placed over the svg (`.dbd-relation-controls`), only the lines themselves are svg.
- Styles of a tooltip: `.dbd-tip` in `db-diagram.css`. Never set `display` on it (a closed popover would show).
- The Save / Load menus are a `<button popovertarget>` + `<ul popover="auto">` in the same shadow root: native.

The demos keep the three documents in three files, `data/schema.json`, `data/positions.json` and
`data/notes.json` (the last two don't have to exist: no table was moved / no note was written), through
`src/demo/files.ts` (`loadDocuments()`, `saveDocument(name, value)`, `removePositions()`), which talks to `api.ts`:
`GET /api/diagram`, `PUT /api/schema`, `PUT /api/positions`, `PUT /api/notes`, `DELETE /api/positions` (env var
`DATA_DIR` moves the directory). `schema.ts` is imported by node too (`api.ts` validates what it
writes), so it has to stay free of DOM and of not erasable syntax.

On a static host there is no `/api` (GitHub Pages answers 404): `loadDocuments()` then returns the copy of
`data/*.json` bundled when building (`import.meta.glob`, chunks loaded only in that case) and nothing is saved,
changes live as long as the page. The status line of the demo says which of the two it is. So what is in `data/`
when `xx build` runs is what the published demos show.

## Commands (xx)

`xx.ts` in the root is the menu of commands, committed and shared. A human types `xx` (menu) or `xx <name>`.
An agent has no `xx` alias, call the binary (details in the `xx` skill):

```sh
XX="${XX_BIN/#\~/$HOME}"
"$XX" --list                 # what exists
"$XX" --gen "<name>"         # the exact script, nothing is executed
FILE="$("$XX" "<name>" < /dev/null)" && /bin/bash "$FILE"
```

| Command       | What it runs                                              | Notes                                                                            |
| ------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `help`        | prints link to GitHub and local urls                      |                                                                                  |
| `dev`         | `vite`                                                    | dev server with HMR, http://localhost:5173                                       |
| `build`       | `tsc -b` then `vite build`                                | typecheck of both tsconfigs, static pages in `./dist`, ready for any static host |
| `prod`        | `node server.ts`                                          | serves `./dist` + the api, doesn't build: run `build` first                      |
| `style:check` | `prettier --config prettier.config.ts --check .`          |                                                                                  |
| `style:fix`   | `prettier --config prettier.config.ts --write .`          |                                                                                  |
| `style:list`  | `prettier --config prettier.config.ts --list-different .` |                                                                                  |

`dev` and `build` pass extra arguments to Vite (`xx dev --port 4000`).

`package.json` scripts (`dev`, `build`, `lint`, `preview`) are what the scaffold came with. `xx` is the primary
interface; ESLint is reachable only as `pnpm lint`, it is not registered in `xx`.

When adding a new way of doing something in the project (test, deploy, generate...), register it in `xx.ts`.
Rules of that file are in the `xx` skill, the important ones: leave everything above `export default` as it is,
keep the list of commands a flat literal object, escape bash variables as `\${x}`.

## Production server (`server.ts`)

- `node server.ts`, no build step and no flags: only erasable TypeScript syntax is allowed in it
  (`erasableSyntaxOnly` in `tsconfig.node.json` guards that, so no `enum`, `namespace`, parameter properties).
- Serves `./dist` with `express.static` (`/<slug>/` is `dist/<slug>/index.html`), anything else is 404: the
  build is static pages, there is no client side routing to fall back to.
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
