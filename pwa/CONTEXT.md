# CONTEXT of the app (PWA)

Everything an AI agent needs to work on the app in this directory. The rest of the repository (the component
itself, the demos, the commands, formatting): [../CONTEXT.md](../CONTEXT.md), its rules apply here too.

Other documents, don't repeat them here: [../PWA.md](../PWA.md) (the design: screens, `project.json`, decisions),
[DEV.md](DEV.md) (for the human: day to day work, installing, release, browsers),
[example-extension/README.md](example-extension/README.md) and [example-plain/README.md](example-plain/README.md)
(for a user of the app).

## What it is

The component `<db-diagram>` as a tool: an installable PWA for Chrome / Edge (Brave after turning on
`brave://flags/#file-system-access-api`). A project is a directory of the disk holding the JSON files of
a diagram. The app reads, edits and saves them in place (File System Access API), watches them, and remembers
the projects. The app adds colors of rows and notes in markdown to the diagram. A project can extend the diagram
with files of its own (types, view, css).
Published at https://stopsopa.github.io/databases/pwa/ by every push to `main`, installed from there.

## Rules

- **Keep this file up to date**, the same way as `../CONTEXT.md`: a change of the app which makes something
  here stale is finished with this file changed.
- **Everything of the app is in `pwa/`** (the user asked for it on 2026-12-21). What it needs from the rest of
  the repository is linked into `pwa/src/` by `../hardlinks.md`, never imported with `../../`.
- **Never edit under `pwa/src/wc/`, `gcp/`, `popover/`, `queryparams/`**: hardlinks, the same files as
  `src/wc/`, `src/demo/gcp/`, `src/demo/popover/`, `src/demo/queryparams/`. Edit the originals. They are ignored
  by git, Prettier and ESLint here (the originals are checked).
- **`src/wc/` is not changed for the app** (three exceptions so far, all features / fixes of the component in its
  own right, 2026-12-21: `onNote(note)` of the props of a row and of a table, `tips.ts` using `renderNote`
  of the diagram also for rows filled before they are attached, and a click inside of the tooltip of a note not
  being a click of its pencil). The app is a consumer of the component, like the demos. Something
  the app needs from the component is a feature of the component: built there, by its rules.
- **A file added to, removed from or renamed in `src/wc/`** gets its row in `../hardlinks.md`. **A runtime export
  added to `src/wc/index.ts`** gets its line in `public/db-diagram.js`.
- **A change of how the app works with a project** changes both example directories, their READMEs, `../PWA.md`
  and the smoke test in the same piece of work.
- **A new feature gets a check in `test/smoke.ts`.**
- **Controls**: the `gcp-css` skill (inside of class `gcp-css`; the current version: `option-row` or a control
  inside of its `<label>`, never `checkbox-wrapper` / `radio-wrapper`). The buttons of the header of a project
  are the small ones (`gcp-small` on `.view-buttons`, the user asked for it on 2026-12-21). **Hints**: the
  `popover-react-tooltip` skill (`interestfor` + `popover="hint" data-popover`, class `gcp-tooltip`: its look is
  `gcp/gcp-tooltip.css`, a file of this repository, not of gcp-css any more). No `title`.
- **A box saying what needs attention** is `<alert-box type alert>` of the `alert-webcomponent` skill
  (`src/alert/alert-box.js`, imported once in `App.tsx`; the user asked for it on 2026-12-28, first on the
  screen of a link). The file is in `.prettierignore`, don't edit it.
- **An icon in a button**: `<span class="gcp-icon" data-icon="name">` of gcp-css, the name added to
  `src/gcp-icons.css` (how: its top comment). An icon only button has `aria-label` (gcp-css makes it square by
  it) and a tooltip. Red: `class="gcp-error"`.
- **A button which removes something** is the red bin guarded by the `popover-react-popconfirm` skill (a card
  of the dashboard has it, the user asked for it on 2026-12-28): the button only opens the question
  (`popoverTarget`), "Remove" in it does the work, `.popconfirm` in `App.css`.
- **Editing a document as JSON** is of the component (the buttons "Schema", "Positions", "Meta" of its toolbar,
  `wc/json.ts`), not of the app: the app only gets the events, as for any other change.
- **Commands of the app are registered in `../xx.ts` with the prefix `pwa_`** (the user asked for it on
  2026-12-21), and listed by `pwa_help`.

## Layout

```
index.html             the page: the import map (first in <head>, keep it there), the manifest
vite.config.ts         root pwa/, static files pwa/public/, output ../dist/pwa/, dev port 5174, preview 4174
tsconfig.json          include ["src"]: a typecheck of its own, referenced by ../tsconfig.json
public/
  manifest.webmanifest start_url and scope "./": the installed app is pwa/ only. protocol_handlers: web+dbdiagram
  icon.svg, icon-192.png, icon-512.png     the pngs were rendered once from the svg (headless Chrome)
  db-diagram.js        the shim: what "db-diagram" resolves to for the files of an extension
  sw.js                the service worker: network first, cache only with no network. Registered in the build only
src/
  main.tsx             the entry: the component on globalThis for the shim, the service worker, <App />
  App.tsx, App.css     which screen is shown (the address), adding a directory, guessConfig()
  Dashboard.tsx        the list of projects, the examples, how to install
  InstallHint.tsx      the bubble pointing at the "Install" icon of the address bar, + its css
  install.ts           useInstall(): the event of the browser offering to install, kept, and its prompt()
  ProjectForm.tsx      create / edit: every field of project.json
  ProjectView.tsx      the header (name, save buttons), the bars, the <db-diagram> element
  config.ts            project.json: type, validator, defaults, STARTER_SCHEMA, pretty()
  fs.ts                the disk: handles, paths (pathIssue()), permissions, pickers
  store.ts             the list of projects in IndexedDB
  documents.ts         Session: the three documents, save modes, watching, conflicts
  extension.ts         transpile, load
  builtin.ts           what the app adds to every diagram (colors, notes in markdown): BUILTIN
  gcp-icons.css        the icons of buttons of gcp-css (data-icon="trash", "edit", "open", arrows, "reload", "copy"): the list of the app
  builtin.diagram.css  its css of the diagram (given as a text), builtin.css: its css of the page
  example.ts           EXAMPLES: the two example directories bundled as texts
  UrlBar.tsx           the address bar at the top of the window: back / forward, the link, reload, copy. + its css
  address.ts           linkOfPage() / pageOfAddress(): the page <-> the link shown and typed in the bar
  link.ts              links web+dbdiagram://...: parseLink(), applyLink() (the parameters over a config)
  launch.ts            a link opened while the app runs: the window already open takes it (window.launchQueue)
  wc/ gcp/ popover/ queryparams/     hardlinks, see the rules
  alert/               alert-box.js of the alert-webcomponent skill, copied as it is (not a hardlink), + its .d.ts
example-plain/         an example project: project.json and data/ only
example-extension/     an example project with extension/ (types.ts, view.ts, theme.css)
test/smoke.ts          the smoke test
cli/dbdiagram.ts       the cli for a user: builds a link from flags / env vars and opens it. No dependencies
CONTEXT.md, DEV.md     this file, the same for the human
EXAMPLES.md            for the human: the commands opening the two example projects with cli/dbdiagram.ts
```

Every file of `src/` starts with a comment explaining it: read that before the code.

## Commands

| Command          | What                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------- |
| `xx pwa_help`    | prints the addresses (dev, preview, published) and the commands                       |
| `xx pwa_dev`     | hardlinks, then the dev server, http://localhost:5174. A tab is enough, no installing |
| `xx pwa_build`   | hardlinks, `tsc -p pwa/tsconfig.json`, build to `dist/pwa/`                           |
| `xx pwa_preview` | every build (as `xx build`), then serves `dist/pwa/`, http://localhost:4174           |
| `xx pwa_stop`    | stops every vite of the PWA of this repository (dev, preview, any port)               |
| `xx pwa_test`    | `node pwa/test/smoke.ts`. Env vars: `CHROME`, `CHROME_ARGS`, `SHOT`                   |

How an agent calls `xx`: "Commands (xx)" of `../CONTEXT.md`. Checks before finishing: `tsc -b`, `eslint pwa`,
Prettier (`xx style:fix`), `xx pwa_test`.

## Build and release

- The third build of the repository. Order in `xx build` and in `pnpm build` (the pipeline runs the second):
  `vite.wc.config.ts` (makes `build/db-diagram.js`), hardlinks, `tsc -b`, the pages (`vite build`, it EMPTIES
  `dist/`), the PWA to `dist/pwa/`. So running `vite build` of the pages alone removes `dist/pwa/`: build the
  PWA again after it.
- All pairs of `hardlinks.md` are validated together, so `build/db-diagram.js` has to exist before any link is
  made: after cloning `xx build` once.
- Release = push to `main` (`.github/workflows/pages.yml`). No version, nothing else.
- Everything is relative (`base: "./"`, `start_url: "./"`, the import map `./db-diagram.js`, `./sw.js`): it
  works under `/databases/pwa/` with no configuration. Never an absolute address in `src/`. In `index.html`
  files of `public/` are written `/icon.svg`: Vite rewrites those to relative ones.
- **Why a tsconfig of its own:** `pwa/src/wc/` and `src/wc/` in one program would declare `<db-diagram>` twice.
- The warning of the build about `:interest-source` comes from `popover.css` of a skill (the minifier doesn't
  know the selector, the rule is kept). Harmless, the build of the pages prints it too.

## How it works

- **`project.json`** (`config.ts`, the format in its top comment) is the whole setup of a project, in the root of
  its directory: name, color, variant, for each document its file and save mode, the extension. Every path is
  relative to it and only downwards (`pathIssue()` of `fs.ts`: a page has access to the picked directory and
  nothing above). The browser keeps only the list: IndexedDB `dbdiagram-app`, `store.ts` (id, the handle, copies
  of name and color for the card). The list is per origin: dev, preview and published each have their own.
- **Permission**: `access(dir, ask)` of `fs.ts`. Asking needs a click, so "Open" of a card asks, and
  `<Opened>` of `App.tsx` shows "Give access" when a project is reached by its address.
- **Screens** (`App.tsx`), the address is the state (`queryparams-react`): nothing = dashboard, `p=<id>` the
  project, `p=<id>&e=1` its form. A directory picked but not a project yet is React state (`draft`): a handle
  can't be in an address.
- **The hint of installing** (`InstallHint.tsx`, its top comment has the reasoning; the user asked for it on
  2026-12-28): on the dashboard a bubble under the address bar with a moving arrow pointing up at the "Install"
  icon of the browser, with "Install" and "Got it" (remembered: `localStorage`). A page can't know where the
  icon is, so the arrow aims at the usual place (`--install-hint-right` of `InstallHint.css`) and the bubble
  shows a drawing of the icon. It can know that the icon is there: `beforeinstallprompt`, caught at the load of
  `install.ts` and kept (it comes once). So no bubble when the app is installed, in a browser which can't
  install, and in the installed app itself (`display-mode: standalone`). `useInstall()` gives the function
  opening the dialog of the browser (`prompt()`, from a click, usable once), also for the button of the section
  "Install as an app". The bubble is the coach mark of the `popover-react-coach-mark` skill: `popover="manual"`,
  `showPopover({ source })` against an empty element fixed at the top.
- **The address bar** (`UrlBar.tsx`, `address.ts`: their top comments have the behaviour and the table of
  translations; the user asked for it on 2026-12-28, a port of `URL_BAR.md` of AgentsMD Studio, in
  `__linked/`): rendered by `App` over every screen, fixed, `body` has `padding-top: --app-urlbar-height`
  (`UrlBar.css`), so everything under it still fills "100%". It shows a link of the protocol, not `?p=<id>`
  (an id means nothing outside of this browser): `name` and, when a link gave it, `dir`. Enter goes with
  `location.assign()` (a real navigation: changes not saved ask), the address is understood in the page, there
  is no server. It follows the page by wrapping `history.pushState` / `replaceState` once (event
  `app_urlbar_change`): `queryparams` writes the address with them. Back / forward are enabled by
  `navigation.canGoBack` / `canGoForward`. Not ported: the 404 screen and everything of express, there is no
  server here (a project not on the list has its own message already).
- **Links** (`link.ts`, its top comment has the format; the user asked for it on 2026-12-27, with the cli):
  `protocol_handlers` of the manifest makes the installed app open `./?link=<link>` for `web+dbdiagram://...`.
  The param `link` of the address (`App.tsx`, `history: "replace"`) shows `<Linked>`: `findLinked()` of
  `store.ts` looks for the project by `path` (the `dir` of an earlier link, kept in the list with the project:
  a handle doesn't tell its path), then by name (the cli sends the name of `project.json` of the directory
  when none was given, so a project added by hand before is found; its `path` is then remembered). Found:
  `open()`, which also removes `link` from the address.
  Not found: the path is shown (the screen starts at the very top of the window, `<Message top>`: the dialog
  of the browser opens in the middle and must not cover the path, the user asked for it on 2026-12-28), "Pick the directory" copies it to the clipboard and opens the picker (a page
  can't open a directory by its path, don't try), then `add(handle, link)`: known directory or valid
  `project.json` = opened, `path` remembered; otherwise the form with `applyLink()` over `guessConfig()`, what
  was not usable is in the notice of the form. `link` stays in the address while the form is shown (a draft is
  state): a reload asks to pick again. A link alone never writes a `project.json`: for a project which exists
  `open` becomes `openLinked(id, link)`, the link waits in the state `pending` of `App` and `<Edit from>` shows
  the form of the settings with `applyLink()` over its `project.json`, but only when that changes something
  (otherwise `onDone()` at once: the project is just opened). `onDone` / `openLinked` are `useCallback`s on
  purpose: they are deps of effects.
  **Windows** (`launch.ts`, its top comment): `launch_handler: focus-existing` of the manifest + the consumer
  of `window.launchQueue`, so a link is taken by the window already open (`location.assign`: the browser asks
  when something is not saved), `window=new` of a link (`--new` of the cli) opens a new one. "Open in new
  window" of a card of the dashboard: `window.open("?p=<id>")` right in the click.
  **The list of parameters is in four places, change them together**: `link.ts`, `OPTIONS` of
  `cli/dbdiagram.ts`, "CLI" of `../README.md`, "Links" of `../PWA.md`.
- **The cli** (`cli/dbdiagram.ts`): a tool of the user, not of the repository (so not in `xx`). One file,
  imports only `node:*`: it is downloaded alone (raw.githubusercontent.com) and run by node, keep it that way.
  Typechecked by `../tsconfig.node.json`. `--app <url>` opens `<url>?link=...` in the browser: the way to try
  a link with the dev server (`node pwa/cli/dbdiagram.ts --app http://localhost:5174/`).
- **Adding a directory**: known → opened; valid `project.json` → added; otherwise the form, pre-filled by
  `guessConfig()` (the JSON files of the root and one level down, recognised by `readFiles()` of `wc/io.ts`).
  Saving the form writes `project.json`, and `STARTER_SCHEMA` when the file of the schema doesn't exist.
- **Documents** (`documents.ts`, class `Session`, no React in it):
  - save mode per document: `auto` = written 300 ms after the last change, `manual` = dirty until `save()` /
    `saveAll()`;
  - everything touching the disk goes through one queue (`run()`): a read never sees the middle of a write of
    the app. Keep new disk work of a session in it;
  - watching = `FileSystemObserver` + focus of the window + every 2 s, all calling one `check()`: each file is
    read and its TEXT compared with what the app last read or wrote (`seen`), so its own writes are not changes;
  - a file changed outside: document clean → `hooks.onDocument()` gives it to the diagram; dirty + manual →
    `conflict` (`takeDisk()` / `keepMine()`); dirty + auto → the app wins; not a JSON → `invalid`, the last good
    one stays;
  - other watched files (`project.json`, the extension) are only reported: `hooks.onFiles(paths)`;
  - `docs` is replaced, not mutated, on every change of state, then `hooks.onState()`: `ProjectView` redraws.
- **The project view** (`ProjectView.tsx`): the `<db-diagram>` element is created by hand in `mount()`, not
  rendered by React, because a change of an extension file replaces it with a new one (given
  `session.current()`: nothing not saved is lost, the history of undo is). Renderers and css are set before the
  documents. Each document goes through the property and the event of the same name (`CHANNEL`). `live`
  (session + element) is state, not a ref: ESLint (`react-hooks/refs`) refuses refs read in render.
  The name of the open project is also `document.title` (`<name> - DbDiagram`, the user asked for it on
  2026-12-21: to see it in the tab), put back on leaving.
  `project.json` changed outside: the whole effect runs again (`reload`), asked first when something is dirty.
- **The extension** (`extension.ts`): `types` / `view` / `css` of `project.json`.
  - a `.ts` is transpiled with `sucrase` (`transforms: ["typescript"]`, `disableESTransforms`: only the types
    go; the one npm package added for the app) to a `.js` NEXT TO IT, written only when it would
    differ, with a first line saying it is generated;
  - `view.js` is imported from a blob url. It imports the component by the bare name `"db-diagram"`: the import
    map of `index.html` points it to `public/db-diagram.js`, a shim re-exporting `globalThis.__dbDiagram`, which
    `main.tsx` sets to the module `wc/index.ts`. So the extension works with the same instance of the component
    as the app (one registration of the element, the same WeakMaps of `row.ts`);
  - a blob can't import relatively: the view is one file at runtime (`import type` is removed, so it is fine);
  - `loadExtension()` never throws: problems are `errors`, shown as bars, the diagram runs with what loaded.
- **The examples** (`example.ts`): `EXAMPLES.plain` = `example-plain/`, `EXAMPLES.extension` =
  `example-extension/`, bundled as texts with `import.meta.glob(..., { query: "?raw", ... })`. The options of
  a glob have to be a literal object, not a constant. Left out of the bundle: `*.js` of the extension (generated
  when the directory itself is opened as a project, which the user does) and `wc/`. The dashboard writes one to
  a directory (`writeExample()`, refuses a directory with a `project.json`), the form uses the extension files
  as templates (`template()`).
- **What the app adds to every diagram** (`builtin.ts`, its top comment has the whole picture; the user asked
  for it on 2026-12-21: colors and notes in markdown started as the extension of `example-extension/` and
  became the default). `BUILTIN` = `renderRow`, `renderTable`, `renderNote`, `css`:
  - `ProjectView.tsx` sets a renderer of `BUILTIN` when the extension has none of that name, and
    `css = [BUILTIN.css, ...extension.css]`;
  - `main.tsx` puts them on `globalThis.__dbDiagram` as `defaultRenderRow` / `defaultRenderTable` /
    `defaultRenderNote`: a view of a project calling "the default one" gets the one of the app. The component is
    not changed, `builtin.ts` itself imports the real defaults from `wc/`;
  - `data.color` of a column (the metadata) belongs to the app. `setColor()` keeps the other keys of `data`.
- **The colors** (`builtin.ts`, `builtin.diagram.css`): one palette of the project for rows and for headers of
  tables (the user asked for it on 2026-12-21: choose from the colors already used in the project, to reuse
  them). `projectColors()` reads them from the diagram the element is in (`getRootNode().host`: `schemas` for
  the colors of tables, `meta` for `data.color` of columns).
  - a table: `renderTable` is the default one given a longer `palette` (the colors of the rows added);
  - a row: a button opening a palette built with the classes of the one of a table (`dbd-colors`, `dbd-swatch`):
    no color, the colors of the project, any color (the picker of the browser);
  - the button is not in the row but in the menu shown next to a hovered row, after "write a note" (asked for
    the same day). `builtin.diagram.css` does it alone: it overrides the offsets of that menu from
    `db-diagram.css` (compact variant), so a change of the menu in the component is repeated in that file;
  - the button and the palette stay shown while the palette is open (class `open` of `.color-holder`, not of
    the row: the diagram owns the attributes of a row). The mouse leaves the row for the palette and for the
    picker of the browser, and what is hidden would close them (it happened).
- **The menu of a header of a table** (`builtin.diagram.css` alone, compact variant; the user asked for it on
  2026-12-21): the header does what a row does. Remove and "write a note" are in a menu on the right of the
  hovered header, the header keeps only the pencil of a note which exists (`.dbd-on`). Offsets copied from the
  menu of a row in `db-diagram.css`.
- **The notes** (the second half of `builtin.ts`; the user asked for it on 2026-12-21): markdown. `renderNote`
  fills the tooltip with `<zero-md>`. The pencil of a row / a table opens a dialog of the app: the renderers
  give the default ones another `onNote`, and save with the original `props.onNote(note)`. The dialog is
  a `<popover-modal>` (registered by the component) with tabs of the `vanilla-tabs` skill ("Markdown", the one it always opens on, and
  "Preview": the user asked for this order on 2026-12-21) and a textarea of the `textarea-resize` skill, appended to `document.body`, NOT to the shadow root
  of the diagram: the tabs library and the textarea library listen on `document`. So its css is `builtin.css`
  (of the page), not `builtin.diagram.css` (a text, `?raw`, for the property `css`). `<zero-md>` and the tabs
  (css + esm js) come from CDNs (`import()` of a full address, not a chunk of the app), loaded on first use,
  with fallbacks when there is no network (plain tooltip, the built-in dialog).
  The tooltip of a note is at most 80% of the window high and scrolls inside (`noteMaxHeight = "80vh"` set in
  `mount()` of `ProjectView.tsx`, the user asked for it on 2026-12-28; the default of the component stays
  "as high as its text").
  The tooltip of a note is white with padding (`.dbd-tip.dbd-tip-note` in `builtin.diagram.css`) and its
  markdown is at 75% of its size (`zoom: 0.75` of `<zero-md>`: its css is in its own shadow root, in px; a half was too small), both
  asked for on 2026-12-21. `MARKDOWN_LOOK` (a `<template>` in `<zero-md>`) gives the light theme always: the
  default one follows the system, and would be dark on our white. Every note is in Inter (https://rsms.me/inter/, `font-feature-settings` as the user gave them; asked for the
  same day): the font is loaded by `builtin.css` (`@import` of `https://rsms.me/inter/inter.css`, a font of the page is known in
  shadow roots too), set for the markdown in `MARKDOWN_LOOK`, for the textarea in `builtin.css`, for the plain
  tooltip in `builtin.diagram.css`.
- **The extension of `example-extension/`** is small on purpose (the user asked for something simple showing
  how to extend, 2026-12-21): a mark "PII" of a column, a button in `rowExtra()` kept in `extra.pii` of the
  column in the schema, styled by `theme.css` (it always takes its place in the row, `opacity` hides it: a table
  must not change its width under the mouse).
- **The smoke test brings its own data** (`FIXTURES` in `test/smoke.ts`): it uses the extension files of
  `example-extension/` and writes its own `project.json` and `data/` over the rest, because the user opens
  that directory as a project and its data changes.

## The smoke test

`test/smoke.ts`: node starts the dev server (Vite's `createServer`) and a headless Chrome, and drives the page
through the DevTools protocol over a WebSocket, with no package.

- The dialog picking a directory can't be automated. The test puts a project in the private file system of the
  browser (OPFS, `navigator.storage.getDirectory()`): the same kind of handle, permission always granted. From
  there it uses the modules of the app in the page (`await import("/src/example.ts")`): that works only with the
  dev server, not with the build.
- `check(what, work)` is one line of the report, `until(what, body)` polls the page, `page(body)` runs the body
  of an async function there. `HELPERS` gives `read()`, `write()`, `diagram()` inside of the page.
- A real hover: `Input.dispatchMouseEvent` (used for the menu of a row).
- `SHOT=/abs/path.png` saves a screenshot of the open project (delete it after looking, don't commit it).
- Brave: `CHROME="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"
CHROME_ARGS="--enable-features=FileSystemAccessAPI"`.
- Links are tested through the address `?link=...` (what the browser opens for the protocol) and by calling
  `applyLink()` in the page.
- Not covered, only by hand: the protocol itself and `launch.ts` (need the installed app), the cli, the real directory picker, "Pick..." of the form, installing, a restart of the
  installed app.

## Things found out the hard way

- **No `import()` of code of the app, no `React.lazy`**: the build has to stay one js file. A chunk loaded later
  has a hash in its name, every release replaces it, and a page (or an installed app) opened before the release
  then fails with "Failed to fetch dynamically imported module" (it happened with `sucrase` on 2026-12-21, the
  first time the app was published twice). The `import()` of the blob of `view.js` is another thing, it stays.
- Vite in dev puts its client script before the import map. Chrome 133+ accepts an import map added later, so
  it works; in the build the map is first.
- `tsc` needs `"DOM.AsyncIterable"` in `lib` for `directory.entries()`. `showDirectoryPicker`,
  `showOpenFilePicker`, `queryPermission`, `requestPermission` and `FileSystemObserver` are not in the types of
  TypeScript: typed by hand in `fs.ts` / `documents.ts`.
- Chrome writes a file through a swap file (`name.crswap`) next to it: seen for a moment in a project directory,
  not a file of the app.
- The environment of the agent may have `NODE_OPTIONS` attaching a debugger: prefix commands with
  `NODE_OPTIONS=`.
- In `xx dev` (the dev server of the demos) the link "Open the app" of the home page doesn't lead to the app:
  it has its own dev server. In the build it does.

## Not done, on purpose

- Runtime imports between files of an extension (would need the service worker serving the directory).
- Opening a `.json` from Finder in the app (`file_handlers` of the manifest).
- More than one diagram in a directory.
