# The DbDiagram app (PWA)

The plan of the app and what was built from it. Everything is in [`pwa/`](pwa/). For an agent working on it:
[pwa/CONTEXT.md](pwa/CONTEXT.md). For a user: [pwa/example-extension/README.md](pwa/example-extension/README.md).

## What it is

`<db-diagram>` (`src/wc/`) draws and edits a database from three JSON documents. The app makes a tool of it: an
installable PWA for Chrome where **a project is a directory of the disk**. The app reads the JSON files from it,
shows the diagram, writes changes back to the same files, and remembers the projects between launches. A project
can extend the component (own types, own rendering of rows / tables, own css) with files kept in the same
directory. An example project directory with a README is a part of it.

Chrome / Edge only: it is built on the File System Access API. Other browsers get a page saying so.

## Published on GitHub Pages, installed from there

Yes: a PWA needs https and static files, GitHub Pages is both. The pipeline (`.github/workflows/pages.yml`)
builds it to `dist/pwa/` with everything else, so every push to `main` publishes it:

**https://stopsopa.github.io/databases/pwa/** → open in Chrome → "Install" in the address bar.

The scope of the installed app is `pwa/` only: the home page and the demos are not a part of it. An installed app
updates itself: the next start with a network gets the new version.

## Decisions

- One directory = one project = one diagram.
- Everything about a project is in **`project.json` in the root of its directory**, all paths in it relative to
  it. That file is the "export": adding a directory which has one is the "import".
- Extension files are written in **TypeScript**. The app writes a `.js` next to each (the same name, the types
  removed) and loads that.
- Saving is set **per document** (schema / positions / meta): `auto` or `manual`. Each has its save button, and
  there is "Save all".
- Files are watched: a change made outside shows in the app at once, a change of an extension file loads the
  extension again.
- Everything in `pwa/`. What it needs from the rest of the repository is hardlinked into `pwa/src/`
  (`hardlinks.md`), `src/wc/` itself is not changed.
- Controls: the `gcp-css` skill. Hints: the `popover-react-tooltip` skill.

## `project.json`

```json
{
  "version": 1,
  "name": "Shop database",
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

- `documents`: the mapping from the internal name of a document to its file, and how it is saved.
- `color`: the color of the project in the app (header, card on the dashboard), to tell projects apart.
- `extension`: all three optional. `css` is the theme of the diagram itself (its `css` property).
- Paths: relative, forward slashes, **only downwards**. `..` and absolute paths are refused: a page gets access
  to the picked directory and nothing above it. So the user picks the directory `project.json` is in.

## What is kept where

| Where                                      | What                                                                                              |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| The project directory                      | `project.json`, the three documents, the extension files (+ the generated `.js`)                  |
| IndexedDB of the browser (`dbdiagram-app`) | per project: id, the handle of the directory, a copy of name and color (for the card), timestamps |

A handle can't be exported, so the list of the dashboard belongs to the browser profile: on another machine
a project is added again by picking its directory (`project.json` brings the rest).

Access: the browser asks when a project is opened after a restart, unless "Allow on every visit" was chosen.

## Screens

| Address        | Screen                                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `?`            | Dashboard: cards of the projects (Open, Edit, Remove from the list), "Add a directory", the example, how to install    |
| `?p=<id>`      | The project: header + the diagram in everything under it                                                               |
| `?p=<id>&e=1`  | The form of the project (`project.json`)                                                                               |
| `?link=<link>` | A link `web+dbdiagram://...` brought here: a known project is opened, for another its directory is picked. See "Links" |

- **Add a directory**: with a valid `project.json` it is added as it is. Without one the form opens, pre-filled:
  the JSON files of the directory (root and one level down) are recognised as schema / positions / meta by
  `readFiles()` of `src/wc/io.ts`. A missing schema file is created as a starter on save.
- **The form**: name, color, look, for each document its path ("Pick..." fills the relative path) and "save
  automatically", for each extension file its path, "Pick..." and "Create from template" (the files of the
  example).
- **The project**: on the left the name of the project, large, on its color. On the right a button for each
  document with its state (auto / saved / not saved / error), "Save all" (ctrl / cmd + S), Edit, Dashboard.
  Bars under the header for what needs attention: a conflict, a file which is not valid, an error of the
  extension, leaving with changes not saved. Closing the window with changes not saved asks.

## The address bar (`pwa/src/UrlBar.tsx`, `pwa/src/address.ts`)

Asked for on 2026-12-28: the installed app is a window without the address bar of a browser. At the top of
every screen: back / forward, an input, reload, copy.

- It shows where the window is as a link of the protocol: `web+dbdiagram://open` on the dashboard,
  `web+dbdiagram://open?name=Shop&dir=/Users/me/shop` in a project (`dir` only when a link gave it before).
  Not the real address: `?p=<id>` is an id of the list of this browser and means nothing elsewhere.
- Copy puts it in the clipboard. Pasted into the bar of another window, or opened from a terminal
  (`open "web+dbdiagram://..."`), it leads to the same project.
- Enter goes to what was typed: a link of the protocol, the address of the app (also `http://localhost:<port>`)
  or a query (`?p=<id>`). Anything else is refused: a red input and the reason under it.
- First click selects all, cmd / ctrl + L focuses it, Esc gives the address of the page back.

## Links: `web+dbdiagram://` and the CLI (`pwa/src/link.ts`, `pwa/cli/dbdiagram.ts`)

Asked for on 2026-12-27: to open the app, or a project, from outside of it, a terminal first of all.

- `protocol_handlers` of the manifest: the installed app is the handler of `web+dbdiagram://` (a web app can
  only have a protocol starting with `web+`), the browser opens `./?link=<the whole link, encoded>` in it. It
  asks once whether the app may handle such links. Only the installed app: for a tab the same address is opened
  by hand (`--app` of the CLI).
- The link: `web+dbdiagram://open?name=Shop&dir=/Users/me/shop&color=%232e7d32&schema=db/schema.json...`.
  Parameters: `name`, `dir` (absolute), `color`, `variant`, `schema` / `positions` / `meta` (files),
  `schema_save` / `positions_save` / `meta_save` (`auto` / `manual`), `types` / `view` / `css`.
- **A page can't open a directory by its path.** So:
  - a project the app knows is opened: found by the path a link gave before (kept in the list of the browser
    with the project), then by the name (the CLI sends the name of `project.json` of the directory when none
    was given). The directory is picked once in the life of a project in a browser, never again;
  - any other: a screen shows the path and "Pick the directory" (the path is copied to the clipboard, to be
    pasted in the dialog). A picked directory of another name than the last part of the path is refused. With
    a valid `project.json` it is added and opened, with none the form of a new project opens, filled in from
    the link (over what was guessed from the files of the directory). Parameters which can't be used are
    listed in the form.
- A link alone never writes a `project.json`, its parameters fill a form the user saves. For a project which
  exists it is the form of its settings, opened only when the link asks for something else than `project.json`
  has (2026-12-28: `--name "Other"` on an existing project was expected to rename it); "Cancel" opens the
  project as it is.
- **Windows** (`pwa/src/launch.ts`, 2026-12-28: every run of the CLI opened one more window): `launch_handler`
  `focus-existing` of the manifest, so a link goes to the window of the app used last. That window navigates
  to the link (with changes not saved the browser asks first). `window=new` in the link (`--new` of the CLI)
  asks for a new window. The dashboard has "Open in new window" on every card.
- The CLI, `pwa/cli/dbdiagram.ts`: one file with no dependencies, downloaded alone and run by node. Every
  parameter is a flag (`--schema-save`) and an env var (`DBDIAGRAM_SCHEMA_SAVE`), `--dir` defaults to the
  current directory, `--print` only prints the link, `--app <url>` opens an address of the app instead of the
  protocol, `--help` lists everything. For the user: "CLI" of the README.

## Documents: saving and watching (`pwa/src/documents.ts`)

- `auto`: written 300 ms after the last change. `manual`: marked not saved until its button or "Save all".
- Watching: `FileSystemObserver` (Chrome 133+) + the focus of the window + every 2 s, all three leading to the
  same check: every file is read and its text compared with what the app last read or wrote (so its own writes
  are not changes).
- A file changed outside: no changes of its own in the app → shown at once. Changes not saved → a bar: "Load
  the file (drop mine)" / "Keep mine". Not a valid JSON → the last good one stays, a bar says why.
- `project.json` changed outside: the project is loaded again (asked first when something is not saved).

## What the app adds to every diagram (`pwa/src/builtin.ts`)

The same in a project with an extension and in one with none:

- **Colors**: a row can be given a color (a button in the menu of a hovered row, kept in `data.color` of the
  column in the metadata). One palette for rows and headers of tables: no color, the colors already used in the
  project, any color.
- **Notes in markdown**: the tooltip of a note is rendered (`<zero-md>`), the pencil opens a large dialog with
  the tabs "Markdown" (the one it opens on) and "Preview". Both libraries come from CDNs on first use, with no network notes are plain.

- **The menu of a header of a table** (the look `compact`): remove and "write a note" are in a menu next to the
  hovered header, as for a row. The header shows only the pencil of a note which exists.

These are renderers given to the element (`renderRow`, `renderTable`, `renderNote`) and css. The component
(`src/wc/`) is not changed for it.

## The extension (`pwa/src/extension.ts`)

Written like any code using the component:

```ts
// extension/view.ts
import { defaultRenderRow, rowExtra } from "db-diagram";
import type { RowRenderer } from "db-diagram";
import type { Types } from "./types.ts";

export const renderRow: RowRenderer<Types> = (props, row) => { ... };
// also: renderTable, renderNote, css
```

1. Transpile: `sucrase` removes the types, `view.js` / `types.js` are written next to
   the sources, only when they would differ.
2. Load: `view.js` is imported from a blob. The name `"db-diagram"` is resolved by the import map of
   `pwa/index.html` to `pwa/public/db-diagram.js`, which hands over the instance of the component the app runs.
3. Apply: `renderRow`, `renderTable`, `renderNote`, `css` go to the properties of the element. What the view
   doesn't export stays the one of the app (`builtin.ts`), and `defaultRenderRow` / `defaultRenderTable` /
   `defaultRenderNote` the view imports from `"db-diagram"` are the ones of the app too: an extension adds to
   what the app draws, it doesn't lose it.
4. A change of one of these files: all of it again, and the `<db-diagram>` element is replaced with a new one
   given the documents as they are in the app (nothing not saved is lost; the history of undo is). A change of
   the css file alone only sets `css`.

Limits: only TypeScript whose types can be removed, the view is one file at runtime (`import type` from others is
fine), and the files run with the rights of the app (the form says so).

## Layout of `pwa/`

```
index.html             the page: the import map, the manifest
vite.config.ts         its own build: root pwa/, static files pwa/public/, output dist/pwa/
tsconfig.json          its own typecheck (referenced by the tsconfig.json of the root)
public/                manifest.webmanifest, icon.svg, icon-192.png, icon-512.png, db-diagram.js (the shim),
                       sw.js (the service worker: starts with no network)
src/
  main.tsx             the entry: the component on globalThis for the shim, the service worker, <App />
  App.tsx, App.css     which screen is shown (the address), adding a directory
  Dashboard.tsx        the list of projects
  ProjectForm.tsx      create / edit: project.json
  ProjectView.tsx      the header and the diagram
  config.ts            project.json: type, validator, defaults
  fs.ts                the disk: handles, paths, permissions, pickers
  store.ts             the list of projects in IndexedDB
  documents.ts         the three documents: save modes, watching, conflicts
  extension.ts         transpile, load
  builtin.ts           what the app adds to every diagram: colors, notes in markdown
  example.ts           the example bundled as texts
  wc/ gcp/ popover/ queryparams/     hardlinks of files of this repository (hardlinks.md), not in git
example-plain/         an example project: the JSON files and project.json only, with its README.md
example-extension/               an example project with an extension (types, view, css), with its README.md
test/smoke.ts          the smoke test in headless Chrome
```

## Commands

| Command          | What                                                                        |
| ---------------- | --------------------------------------------------------------------------- |
| `xx pwa_dev`     | dev server, http://localhost:5174                                           |
| `xx pwa_build`   | typecheck + build to `dist/pwa/` (`xx build` does it too)                   |
| `xx pwa_preview` | every build (as `xx build`), then serves `dist/pwa/`, http://localhost:4174 |
| `xx pwa_test`    | the smoke test in headless Chrome                                           |

After cloning run `xx build` once: the hardlinks need `build/db-diagram.js` to exist.

## Not done, on purpose

- Runtime imports between extension files (would need the service worker serving the directory).
- Opening a `.json` from Finder in the app (`file_handlers` of the manifest).
- More than one diagram in a directory.
