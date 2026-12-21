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
- **Every demo page has the same two tabs and the same JSON panel** (the user asked for it on 2026-12-12, for
  all demos from then on): the component working in the first tab, the full setup of that example from scratch
  in the second, the JSON documents in tabs on the right behind a draggable bar. How: "Demos" below. A demo
  which changes has its "How to build it" tab updated in the same piece of work.
- **A demo either uses the component as it is or extends it, never both** (the user asked for it on
  2026-12-12): the home page lists the demos in two groups which are levels, "The component as it is" first,
  "Extending the component" second. A demo of the first group adds nothing of its own: no `renderRow` /
  `renderTable` / `renderNote`, no `css`, no `extra`, no `data`, no type parameter, not even behind a checkbox which is off.
  Anything like that is a demo of the second group, and its page and its "How to build it" tab say that it is
  an extension and name what is the component and what is added. See "The demos which exist".
- **The lists of downloaded files in the "How to build it" tabs have to match reality** (the user asked for it
  on 2026-12-12). Under every `npx degit ...` of `src/demo/*/howto/*.sh` a comment lists what the command
  downloads: every file of `src/wc/` (and of `src/dbdiagram/` in the React ones), with a few words about each.
  A file added to, removed from or renamed in one of these two directories is changed in all of them in the same
  piece of work: `disk/howto/install.sh`, `stars/howto/install.sh`, `colors/howto/install.sh`,
  `wc/howto/bundler.sh`. Check: `git ls-files src/wc src/dbdiagram` against `grep -rn -A22 degit src/demo/*/howto/*.sh`.
- **The skills in `skills/` describe the public interface and have to stay true.** `dbdiagram-vanilla` (the
  file from `cdn/`) and `dbdiagram-react` (`src/wc/` + `src/dbdiagram/` copied with degit). A change of a
  property / prop / event / field of the JSON documents / export of `src/wc/index.ts`, or of what is in `cdn/`,
  is made in both `SKILL.md` files in the same piece of work (also the "How to build it" tabs, see "Demos").
  Their `description` in the frontmatter stays one short sentence, and the files stay compact (the user asked for
  both on 2026-12-12): nothing is left out, but no repeated examples, short starter schemas, tables and
  bullets instead of prose. A skill added to or removed from `skills/`: also `SKILLS` in
  `src/demo/install/Install.tsx` and the README.
- **The app in `pwa/` is a consumer of `src/wc/`, with copies kept by `hardlinks.md`.** See "The app (PWA)".
  A file added to, removed from or renamed in `src/wc/` gets its row in `hardlinks.md` in the same piece of
  work, and a runtime export added to `src/wc/index.ts` gets its line in `pwa/public/db-diagram.js`. Never edit
  anything under `pwa/src/wc/`, `gcp/`, `popover/`, `queryparams/`: they are the same files as their originals.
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
disk/ wc/ variant-wc/ variant-react/ stars/ wc-custom/ colors/ css-wc-*/ css-react-*/
                      index.html of each demo: a static page of its own, see "Demos"
src/
  main.tsx            mounts <Demos demo={data-demo of #root} /> in #root, in StrictMode
  demo/               demos of the component, see "Demos"
    Demos.tsx         the list of demos (home page) + the frame of the page of one demo
    files.ts          load / save of the JSON documents: api.ts, or the bundled copy on a static host
    disk/DemoDisk.tsx the React component as it is: loads/saves the JSON files through api.ts
    wc/DemoWc.tsx     the web component as it is, used with plain DOM
    variant/          the two variants (variant="comfortable"), as it is: a demo for the web component, one for React
    stars/            extending: the React component with `extra` in the schema and a React custom row
    wc-custom/        extending: the web component with a custom row and custom css
    colors/           extending: the web component with an extended type and a custom row
    css/              the css demos: twelve small ones, one per way of getting css in. See "The css demos"
    page/             DemoPage.tsx (the two tabs of every demo page), HowTo.tsx + Code.tsx (the second tab)
    split/            Split.tsx: the layout of every demo (diagram | draggable bar | JSON in tabs)
    tabs/             Tabs.tsx + css of the vanilla-tabs skill, used by page/ and split/
    ace/              ace-web-component.js of the ace-editor-web-component skill, used by page/Code.tsx
    gcp/              gcp-css.css of the gcp-css skill: form controls of demo pages, imported by Demos.tsx
    install/          Install.tsx: the tab "Install the skill" of the home page
    pwa/              Pwa.tsx: the tab "The app (PWA)" of the home page, and the icon of the app
    popover/          popover-react.d.ts of the popover-react-tooltip skill (types of interestfor)
    queryparams/      the queryparams-react skill: state of the home page in the address
    Icon.tsx          the React / JS icon before links, in the filter and before the names of skills
  wc/                 the web component <db-diagram>: the whole diagram, see "Application"
                      popover/ inside: files of skills, copied as they are
  dbdiagram/          the React component <DbDiagram />: a thin wrapper of src/wc/
data/                 JSON files of the demo, read and written by api.ts, bundled into the build too
public/               files copied to dist as they are (favicon.svg, icons.svg, .nojekyll for GitHub Pages)
dist/                 output of the build, ignored by git: static pages, served by server.ts or any static host
build/                output of vite.wc.config.ts, ignored by git: db-diagram.js, the original of cdn/db-diagram.js
cdn/                  files a page loads straight from GitHub Pages: hardlinks of their originals (hardlinks.md),
                      ignored by git, copied to dist/cdn/ by the build. See "Release"
pwa/                  the app: an installable PWA, a project of its own inside. See "The app (PWA)", PWA.md
PWA.md                the plan and the design of the app
skills/               dbdiagram-vanilla/, dbdiagram-react/: SKILL.md of each, how to use the component elsewhere
bash/hardlink/        hardlink.ts of the hardlink skill, copied as it is
README.md             short: what the project is, the link to the published demos, how to load it
hardlinks.md          config of it: the pairs original, copy of everything in cdn/
.github/workflows/    pages.yml: build and publish to GitHub Pages on every push to main

server.ts             static server of ./dist for production + api.ts
api.ts                /api/* middleware of the demo, mounted in server.ts and in vite.config.ts
vite.config.ts        Vite config: base "./", the list of pages of the build (DEMOS), api.ts in the dev server
                      `server.watch.ignored`: `__linked/` (symlinks to other repositories, the watcher would
                      crawl them all and make the dev server slow), `build/`, `cdn/`. Keep it
vite.wc.config.ts     the second build: src/wc/ alone as one file, build/db-diagram.js
pwa/vite.config.ts    the third build: the app, root pwa/, to dist/pwa/
xx.ts                 menu of project commands (xx tool)
prettier.config.ts    Prettier config
.prettierignore       what Prettier skips
eslint.config.js      ESLint config
tsconfig.json         only references the two below and pwa/tsconfig.json
tsconfig.app.json     browser code: include ["src"] without src/demo/*/howto, DOM lib, types vite/client
tsconfig.node.json    node code: include ["vite.config.ts", "vite.wc.config.ts", "pwa/vite.config.ts",
                      "pwa/test/smoke.ts", "server.ts", "api.ts"], types node
```

## Application

The diagram is a **web component**, `<db-diagram>`, in `src/wc/`: a custom element with a shadow root, written
in plain TypeScript with no framework (one npm package: the `interestfor` polyfill). The React component `<DbDiagram />` in
`src/dbdiagram/` is a thin wrapper of it. Every file starts with a comment explaining it.

`src/wc/` (portable on its own):

| File                    | What it is                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| `index.ts`              | The entry: importing it registers `<db-diagram>` and exports everything a page needs.            |
| `db-diagram.ts`         | The element (`DbDiagramElement`): properties, events, canvas, relations, toolbar, history.       |
| `db-diagram.css`        | All its styles, adopted into the shadow root (imported as text: `?inline`).                      |
| `types.ts`              | `DiagramTypes` (the type parameter), `RowProps` / `TableProps`, `RowRenderer` / `TableRenderer`. |
| `table.ts`              | `defaultRenderTable()`: the default function drawing a table, `tableExtra()`.                    |
| `row.ts`                | `defaultRenderRow()`: the default function drawing a row, `rowExtra()`, `editable()`.            |
| `note.ts`               | `defaultRenderNote()` (a note in its tooltip) and the modal dialog a note is written in.         |
| `tips.ts`               | `TIPS` (texts) and `setTip()`: writes the markup of the tooltip skill for an element.            |
| `icons.ts`              | `icon(name)`: inline svg icons of the buttons. No text glyphs (×, ↶...) on buttons.              |
| `dom.ts`                | `h()` / `s()` to create html / svg elements, `keyed()` to keep a list of children in sync.       |
| `schema.ts`             | The spec of the JSON documents (`DbSchema`, `DbPositions`, `DbMeta`) as types + validators.      |
| `layout.ts`             | Pure geometry: cascade layout, lines of relations, and `METRICS`: the numbers of each `variant`. |
| `meta.ts`               | Pure functions for the metadata document (`DbMeta`): notes and data, get, set, rename, prune.    |
| `edit.ts`               | Pure functions for every change of the schema the UI can make.                                   |
| `io.ts`, `zip.ts`       | "Save" / "Load": the documents as files of the user (separate, zip, combined), a minimal zip.    |
| `react.d.ts`            | Declares the `<db-diagram>` tag for JSX. Types only, projects without React can delete it.       |
| `popover/`, `textarea/` | Files of skills, see "Files of skills".                                                          |

`src/dbdiagram/` (needs `src/wc/` next to it, `react`, `react-dom`):

| File            | What it is                                                                                           |
| --------------- | ---------------------------------------------------------------------------------------------------- |
| `DbDiagram.tsx` | `<DbDiagram />`: props to properties of the element, its events to callbacks, portals for renderers. |
| `types.ts`      | The types of the web component + `element` / `children` in the props of React renderers.             |
| `RowView.tsx`   | `<RowView />`: the default row for a React custom row to wrap (calls `defaultRenderRow`).            |
| `TableView.tsx` | `<TableView />`: the same for a table.                                                               |

The interface of the element (details: top comment of `src/wc/db-diagram.ts`):

| What                | Web component                                                       | React wrapper                        |
| ------------------- | ------------------------------------------------------------------- | ------------------------------------ |
| documents in        | properties `schemas`, `positions`, `meta` (objects, not JSON text)  | props of the same names              |
| documents out       | events `schemas`, `positions`, `meta` (`e.detail`), or `el.on()`    | `onSchemas`, `onPositions`, `onMeta` |
| custom table / row  | properties `renderTable`, `renderRow`: `(props, element) => void`   | the same props, React components     |
| custom note tooltip | property `renderNote`: `(note, box) => void`                        | prop `renderNote`                    |
| custom css          | property `css` (string / `CSSStyleSheet` / array), `--dbd-*`, parts | prop `css`                           |
| look                | property / attribute `variant`: `"compact"`, `"comfortable"`        | prop `variant`                       |
| options             | `generateName`, `viewPadding`, `noteMaxWidth`, `noteMaxHeight`      | props of the same names              |
| methods             | `undo()`, `redo()`, `fit()`, `save(format)`, `load(files)`          | not exposed                          |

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
- **The three documents, three channels** (the user defined it on 2026-12-12): `schema` is the structure
  (tables, columns, relations), `positions` the layout, `meta` the metadata: everything else kept about a table
  or a column. Notes are the first, built-in use of the metadata, not a document of their own: the document was
  called `notes` (`DbNotes`, `notes.json`, event `notes`, `onNotes`) before that day, don't bring the name back.
- Data of the application, two places. The diagram never reads or validates either, it carries them through
  every operation, undo, save and load, and gives them to the renderers:
  - `extra` of a table / a column **in the schema** (`props.extra`, `props.onExtra()`, edits in `edit.ts` spread
    what they don't know). It shows that the schema itself can be extended. Called `meta` before 2026-12-12;
  - `data` of a table / a column **in the metadata** (`props.data`, `props.onData()`, functions of `meta.ts`).
    It follows renaming and is dropped with the table / the column, like notes.
- Generic: `DbDiagramElement<T>` / `<DbDiagram<T>>` where `T extends DiagramTypes = { schema: DbSchema;
positions: DbPositions; meta: DbMeta }`. `DbSchema<TableExtra, ColumnExtra>` types `extra`,
  `DbMeta<TableData, ColumnData>` types `data`, and from `T` follow
  the types of the events and of the props of the renderers. Inside, the element works on the base types.
- Every change of the documents goes through `change(schema, positions, meta)` in `db-diagram.ts` (null: not
  changed): it validates, records one step of the undo / redo history (a snapshot of all three documents) and
  fires the events. A new operation has to go through it too.
- Tables and columns are identified by name, there are no ids. Renaming cascades to relations, positions and
  meta, removing drops what belonged to the removed thing from all three documents.
- `DbPositions.tables[name]` is `{ x, y, bezier? }`. `bezier` holds the points the lines of relations are led
  through by hand, kept on the table with the foreign key: `[{ column, to: { table, column }, points: [{ x, y }] }]`,
  absolute canvas coordinates. Points follow a table being dragged (`shiftRoutes()` in `layout.ts`).
- `DbMeta.tables[name]` is `{ note?, data?, columns?: { [column]: { note?, data? } } }`: namespaced, the keys of
  the component (`note`) and what belongs to the application (`data`) are kept apart, a new built-in use of the
  metadata gets a key of its own next to `note`. Entries with nothing in them are not kept. A note is
  `{ type, note }` (both strings).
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
- Heights of the parts of a table are numbers of `layout.ts` given to the css as variables: lines are
  calculated from them, only the width of a table is measured in the DOM.
- **Variants** (the user asked for it on 2026-12-12: the look of the designer of phpMyAdmin, compact, straight
  lines, switched by a property of the tag, and the same day: THAT one is the default). `"compact"` is the
  default (`DEFAULT_VARIANT`), `"comfortable"` the alternative: the look the diagram had before, bigger tables,
  curves. Don't call a variant "default": the name has to stay true when the default changes. The variant is
  kept only in the attribute (the getter reads it, the setter writes it, the default one = no attribute),
  a variant is two things which have to agree:
  - its numbers, `METRICS[variant]` in `layout.ts` (`Metrics`: heights, `footerH: 0` = no footer, `stub`,
    `spread`, `straight`). Every function of `layout.ts` needing them takes `Metrics` as its last argument, the
    element passes `this.metrics`. Never a constant of a size in `db-diagram.ts`;
  - its look in `db-diagram.css`. For a historical reason the file is layered the other way round than the
    default: its rules are "comfortable", and the last section overrides them with "compact" under
    `:host(:not([variant="comfortable"]))`, so it applies whenever the attribute is not "comfortable". No new
    file: css only, the DOM of a table and of a row is the same in every variant (so custom rows / tables work
    in all, but css of an application written for one look, sizes mostly, should be checked in the other).
  - Compact takes what is not set out of the table and shows it next to it on hover: the controls of a row
    absolutely positioned on its right (fixed offsets, a `::before` of the row keeps the hover on the way), "+
    column" under the table. That is why a hovered table gets `z-index` with `!important`. The width of a table
    must not change on hover (lines would jump): nothing hover-only may take room in a row.
  - Straight lines are still `Segment`s (cubic beziers with the control points on the line), so points of
    a route, hit testing and the middle of a line work unchanged. `bezier` stays the name in `DbPositions`.
  - With straight lines a point of a route being dragged (a new one too) snaps to the x / y of its two
    neighbours, so a line gets vertical / horizontal (the user asked for it on 2026-12-12): on by default, shift
    held = free movement, shift is reserved for that. `snapPoint()` in `layout.ts`, `dragPoints()` in
    `db-diagram.ts`, `SNAP_DISTANCE` pixels of the screen. Ctrl / cmd / alt + click removes a point, never shift.
  - With straight lines the points also follow a moved table differently (the user asked for it on 2026-12-12):
    what is vertical stays vertical, what is horizontal stays horizontal, the other lines get longer or shorter.
    `shiftRoutesAligned()` in `layout.ts` (the rules are in its comment), chosen by `shiftLines()` in
    `db-diagram.ts`, used both while a table is dragged and when it is dropped. Curves keep `shiftRoutes()`.
  - The sides of the tables a line leaves from are picked the way phpMyAdmin does it, in BOTH variants (the user
    asked for it on 2026-12-12, first for straight lines, then for curves too: don't wait until one table is
    entirely beside the other): the pair of sides horizontally closest to each other, `sides()` in `layout.ts`.
  - The documents know nothing about the variant. A new variant: `VARIANTS` + `METRICS` in `layout.ts`, a css
    section, the type in `react.d.ts`, the tables of properties in both `SKILL.md`.

### Demos

Every page is a static html file (multi page build of Vite), there is no router and nothing in the hash:

| Address    | File                | What                                                       |
| ---------- | ------------------- | ---------------------------------------------------------- |
| `/`        | `index.html`        | `<div id="root">`: the list of demos                       |
| `/<slug>/` | `<slug>/index.html` | `<div id="root" data-demo="<slug>">`: the page of one demo |

The home page (`<List>` in `Demos.tsx`), from the top:

- **The filter**: two checkboxes, "vanilla" on the left and "react" on the right (the order the demos are
  listed in), both ticked. Unticking one hides everything of that kind (`icon` of a demo / of a skill: `"js"` /
  `"react"`) in BOTH tabs. Hiding both makes no sense, so unticking the only one ticked ticks the other one
  instead. Styled by the `gcp-css` skill: `src/demo/gcp/gcp-css.css`, imported once in `Demos.tsx`, read the
  comment on its top before using it for another control of a demo page.
- **Three tabs** of the `vanilla-tabs` skill: "Demos" (`<DemoList>`: the groups of links), "Install the skill"
  (`src/demo/install/Install.tsx`) and "The app (PWA)" with the icon of the app in its label
  (`src/demo/pwa/Pwa.tsx`: what the app is, the link to it, how to install it; the user asked for it on
  2026-12-21). The last one is not filtered by the checkboxes.
- **The install tab**: the checkbox "Install globally (-g)" adds `-g` to the end of every command, then one box
  for each skill of `skills/` (icon, name, what it is, its name and its two `npx skills add` commands, links to
  GitHub) and one for both at once. Everything to copy has a button copying it to the clipboard, with a tooltip
  of the `popover-react-tooltip` skill (`interestfor` + `popover="hint" data-popover`, look: `gcp-tooltip`)
  which says "Copied" for a moment. A new skill: add it to `SKILLS` in `Install.tsx`.
- **The state is in the address** (the `queryparams-react` skill, `src/demo/queryparams/`, the config is in
  `Demos.tsx`): `t` the open tab (`install`, `pwa`, the back button returns), `v` / `r` the two checkboxes of the
  filter (`0` when unticked), `g` "Install globally" (`1`). A value equal to its default is not in the address.
  New state of the home page goes there too, never into `useState`.

The home page alone has the "Fork me on GitHub" ribbon: `<github-ribbon>` in `index.html` itself (script from
jsdelivr in its `<head>`, hidden in print), not in React.

All of them load `src/main.tsx`, which gives `data-demo` to `<Demos />` (`src/demo/Demos.tsx`): it renders the
list, or the demo under a bar with a link back. Links between pages are relative (`<slug>/`, `../`) and
`base: "./"` in `vite.config.ts` makes every address in the build relative, so `./dist` works from any directory
of any static host with no configuration: GitHub Pages (`https://<user>.github.io/<repository>/`) included,
`public/.nojekyll` is there for it. Never write an absolute address (`/something`) of a page or an asset in `src/`.

A demo is `src/demo/<directory named after its purpose>/Demo<Name>.tsx`: a default export of a component which
fills its parent. Files only that demo needs (css, custom rows) live in the same directory. To add one:

1. create the file and add an entry to its group in `GROUPS` in `Demos.tsx` (slug, `icon`: `"react"` for a demo
   of the React component, `"js"` for the web component used with plain JavaScript, shown before the link, title,
   `lazy(() => import(...))`): as it is or extending, see the rules on the top. The home page is just lists of
   links, so the title has to say what the demo presents;
2. create its page: copy `disk/index.html` to `<slug>/index.html`, change `data-demo` and `<title>`;
3. add the slug to `DEMOS` in `vite.config.ts` (the pages of the build);
4. build it the way every demo is built, the three parts below: the two tabs, the "How to build it" tab, the
   JSON panel. `src/demo/wc/` is the shortest one to copy from.

Demos import from `src/dbdiagram/` and `src/wc/`, never the other way round.

#### The two tabs of a demo page (required)

Every demo renders itself in `<DemoPage>` (`src/demo/page/DemoPage.tsx`), which is `<Tabs>` of the `vanilla-tabs`
skill filling the page:

| Tab               | What is in it                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------------- |
| "Demo"            | the children: the component of this project working (its options, the status, the JSON panel)   |
| "How to build it" | the prop `howto`: the full setup of that example from scratch. Lazy: rendered when first opened |

```tsx
export default function DemoWc() {
  return (
    <DemoPage howto={<HowToWc />}>
      <div className="demo-wc">
        <header>...options, status</header>
        <Split panel={<JsonTabs documents={documents} />}>
          <db-diagram ref={ref} />
        </Split>
      </div>
    </DemoPage>
  );
}
```

#### How to: the second tab (required)

`src/demo/<demo>/HowTo<Name>.tsx`, written with `<HowTo lead>`, `<Step title>` (`page/HowTo.tsx`: numbered steps)
and `<Code file lang value />` (`page/Code.tsx`). The rules:

- **From scratch.** The reader has nothing: every step somebody has to take, in order, and every file complete
  (not fragments). What to install or load, then the code.
- **The way of getting the component matches the demo:**
  - a demo of the web component with no build step: `<script type="module">` importing from
    `https://stopsopa.github.io/databases/cdn/db-diagram.js` (what `vite.wc.config.ts` builds), or
    `<script type="module" src>` when nothing is imported, with the note about the order of scripts;
  - a demo using TypeScript: a new Vite project, `npx degit stopsopa/databases/src/wc src/wc`,
    `npm install interestfor`, `import ... from "./wc/index.ts"`;
  - a React demo: the same plus `npx degit stopsopa/databases/src/dbdiagram src/dbdiagram`, then how
    `<DbDiagram />` and React components for rows / tables are rendered.
- **It does the same as the first tab**, without what belongs only to this repository (`files.ts`, `api.ts`,
  `<Split>`): the documents are kept in `localStorage` there, with a comment saying a real page talks to its server.
- **The code is real files**, `src/demo/<demo>/howto/*` (`index.html`, `main.ts`, `App.tsx`, `install.sh`...),
  imported as text: `import page from "./howto/index.html?raw"`. They are files of the reader's project, not of
  this one: their imports (`./wc/index.ts`) don't resolve here, so the directory is excluded from
  `tsconfig.app.json` and from ESLint. Prettier formats them.
- **A file the reader already has** (copied with degit) can be shown too, as a part cut out of the real file
  imported with `?raw`, never a copy: `HowToDisk.tsx` shows the types of `DbSchema` from `src/wc/schema.ts`
  (between the markers `export const VERSION` and `export type Point`, keep them when editing that file).
- **The code is shown with `<Code>`**, never `<pre>`: it renders `<ace-editor readonly>` of the
  `ace-editor-web-component` skill (`src/demo/ace/`, see "Files of skills"). `lang` is a mode of Ace (`html`,
  `typescript`, `tsx`, `css`, `sh`, `json`), `file` the name shown above the code.
- **Check it**: a page with no build step can be run as it is against `dist/cdn/db-diagram.js` (replace the address
  with a local one). When the interface of the component changes, the files in `howto/` change with it.

#### The JSON documents: tabs on the right, behind a draggable bar (required)

Inside of the first tab every demo shows the diagram and its three documents with `src/demo/split/`:

```tsx
import { JsonTabs, Split } from "../split/Split.tsx";
import type { Documents } from "../split/Split.tsx";

const [documents, setDocuments] = useState<Documents>({}); // { schema?, positions?, meta? }
// merge what was loaded and what every event of the diagram brings:
//   setDocuments((all) => ({ ...all, schema }))

<Split panel={<JsonTabs documents={documents} />}>
  <db-diagram ref={ref} />
</Split>;
```

- `<Split panel={...}>diagram</Split>` (`Split.tsx`, `Split.css`) puts the diagram in a frame on the left, the
  panel on the right and a vertical bar between them. The bar is dragged left and right to resize the panel
  (pointer events on `window`, limits `PANEL_MIN` / `DIAGRAM_MIN`, the width is state of `<Split>`). No panel
  given (`undefined` / `null` / `false`): no bar, the diagram takes all the room.
- The panel is always `<Tabs>` of the `vanilla-tabs` skill, one tab per file: `schema.json`, `positions.json`,
  `meta.json`. `<JsonTabs documents />` is the ready one, read only (every demo but `disk`).
- A demo where the JSON is edited gives tabs of its own with the same labels (`disk`: a textarea in each, a dot
  in the label marks a text which is not valid). `pretty.ts` is the JSON to text function they share.
- `Split.css` makes the tabs fill the panel and the open one scroll. It only sets the height and the second row
  of the grid of the tabs, the layout of `vanilla-tabs.css` is not overridden.

#### The demos which exist

| Demo            | Group     | Directory             | What it shows                                                                                         |
| --------------- | --------- | --------------------- | ----------------------------------------------------------------------------------------------------- |
| `disk`          | as it is  | `src/demo/disk/`      | The React component: documents in files on the disk (`api.ts`), editable JSON in the tabs.            |
| `wc`            | as it is  | `src/demo/wc/`        | The web component used with plain DOM: properties in, events out.                                     |
| `variant-wc`    | as it is  | `src/demo/variant/`   | The web component with `variant="comfortable"`, a checkbox switching the attribute.                   |
| `variant-react` | as it is  | `src/demo/variant/`   | The React component with `variant="comfortable"`, a checkbox switching the prop.                      |
| `stars`         | extending | `src/demo/stars/`     | The React component + `extra.starred` of a column and a React custom row (`StarRow.tsx`), prop `css`. |
| `wc-custom`     | extending | `src/demo/wc-custom/` | The web component + `renderRow` (a star) and `css` (styles of the star, a theme), plain JavaScript.   |
| `colors`        | extending | `src/demo/colors/`    | The web component with typed `data.color` of a column in `meta.json`, a custom row with a picker.     |

Inside of a group the demos of the web component come first and the React ones after them (the user asked for
it on 2026-12-12): `<DbDiagram />` is a wrapper, the web component is the thing itself. So the home page lists
`wc`, `variant-wc`, `disk`, `variant-react`, then `wc-custom`, `colors`, `stars` (a variant demo follows the
demo it is a variant of). The two variant demos are "as it is": the variants are a part of the component.
Every other demo shows the default variant, compact. Their
how-to for React reuses `install.sh` and `main.tsx` of `disk/howto/`.

The groups are `GROUPS` in `Demos.tsx`, rendered on the home page as sections with a title and a lead: the two
above and "Styling", the css demos below.
An extending demo is the "as it is" demo of the same kind plus the extension (`stars` = `disk`, `wc-custom` =
`wc`), and its "How to build it" tab links back to that one.

#### The css demos

`src/demo/css/`: one demo per way css gets into the diagram, each for the web component and for React, twelve
pages (the user asked for it on 2026-12-12: a separate page for each technique, each as simple as possible).
The same theme every time, only the way it gets in differs:

| Technique | Slugs                               | How the css gets in                                                              |
| --------- | ----------------------------------- | -------------------------------------------------------------------------------- |
| `page`    | `css-wc-page`, `css-react-page`     | nothing injected: `page.css` of the page, `--dbd-*` variables and `::part()`     |
| `string`  | `css-wc-string`, `css-react-string` | a string given to `css`                                                          |
| `sheet`   | `css-wc-sheet`, `css-react-sheet`   | one `CSSStyleSheet` created once: parsed once, shared by every diagram given it  |
| `inline`  | `css-wc-inline`, `css-react-inline` | `theme.css` imported with `?inline` (the text, bundled), one stylesheet of it    |
| `fetch`   | `css-wc-fetch`, `css-react-fetch`   | `theme.css` fetched once, one stylesheet of it                                   |
| `module`  | `css-wc-module`, `css-react-module` | `theme.css` imported `with { type: "css" }`: a CSS module script, not everywhere |

- **Every technique is labelled, the same way in three places** (the user asked for it on 2026-12-12): the link
  on the home page is followed by tags, `once for all instances` or `for each instance separately` and what the
  technique is written in, `html, css` (declarative, no JavaScript), `js` or `css, js` (a css file handed over
  by JavaScript). They are `tags` of the demo in `GROUPS` (`{ kind: "note" | "limit" | "scope" | "group" | "lang", text }`; `limit` is for a limitation such as "not in
  every browser": red, with a red bulb on its left),
  rendered by `<Tags>` as separate `<span class="demos-tag demos-tag-<kind>">` under the link (a `<br />` after it), one color per
  kind (`Demos.css`), never written into the title in brackets; the demo and its how-to start with the same scope as a badge (`scope` of the frames and
  of `<HowToCss>`). Only `string` is "for each instance": a string is parsed by every diagram given it. The
  stylesheet techniques are "once" because the stylesheet is loaded and parsed once, although every diagram
  still has to be given it.
- **A "once for all" technique ends its how-to with the step "Only a group of diagrams"** (`group` of
  `<HowToCss>`, written once in `frame.tsx`): for `page` an ordinary selector with a class / an attribute of
  the tag, for the stylesheet techniques one stylesheet given to all diagrams with rules limited by
  `:host(.class)` / `:host([attribute])`. `<DbDiagram />` can be grouped by `className` only.
- **The order on the home page** (the user set it on 2026-12-12, it overrides "the web component first" inside
  of this group): declarative techniques (`html, css`) first, then the ones involving JavaScript. Inside of
  each: once for all instances with control over groups, then once for all with no groups, then for each
  instance separately. Ties: the web component before React. So now: `page` (wc, react), then `sheet`,
  `inline`, `fetch`, `module` (wc, then react), then `string` (wc, react). A technique which can be limited to
  a group has the tag `group` ("groups: by class or attribute", for React "groups: by class").
- `frame.tsx` holds everything which is not the technique: `<WcCssDemo inject>` and `<ReactCssDemo>` (the two
  tabs, the JSON panel, the documents through `files.ts`) and `<HowToCss lead steps>`. So a demo file
  (`wc/DemoCssWc<Name>.tsx`, `react/DemoCssReact<Name>.tsx`) is the technique, its texts and nothing else. Keep
  it that way: no options, no second feature in one of them.
- `theme.css` is the one stylesheet of the file techniques, also shown in their how-to (`?raw`). `page.css` is
  the css of the page of the `page` demos.
- Exceptions from the rules of "How to" above, on purpose, for these demos only: there is no `HowTo<Name>.tsx`
  (the steps are a list in the demo file), `howto/` is one directory for all twelve (`wc-<name>.html`,
  `react-<name>.tsx`...), and the pages of the how-to keep nothing (no `localStorage`): a starter schema and the
  technique.
- Things found out the hard way, keep them:
  - the dev server of Vite answers a css file of `src/` with JavaScript unless the request asks for `text/css`,
    so `fetch` sends `Accept: text/css`. A static server doesn't need it, the how-to pages don't have it;
  - Vite rewrites a dynamic `import()` of a relative address into a request for JavaScript (`?import`), which
    breaks a CSS module script. A full address (`new URL(url, location.href).href`) is left alone;
  - `diagram.css = '@import ...'` doesn't work: constructed stylesheets ignore `@import`.
- A new technique: add the name to `CSS_DEMOS` in `vite.config.ts`, the two demo files, the two
  `css-*-<name>/index.html`, the two entries in `GROUPS`, the row above, and mention it in "Styling" of both
  `SKILL.md`.

`src/demo/tabs/` holds `Tabs.tsx` + `vanilla-tabs.css` of the `vanilla-tabs` skill (React mode, copied with
a comment on the top, in the ignores of Prettier and ESLint): tabs for demo pages only, never for `src/wc/`.
They are rendered by `<DemoPage>` (the two tabs of the page) and inside of the panel of `<Split>`, both import
the css. Nested: the selectors of `DemoPage.css` use `>` so they don't reach the tabs of the panel.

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

Outside of `src/wc/`, for demo pages only:

| Skill                      | Files in the project                                                                      | Used for                                          | State |
| -------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------- | ----- |
| `vanilla-tabs`             | `src/demo/tabs/Tabs.tsx`, `vanilla-tabs.css`                                              | every `<Tabs>` of the demo pages                  | as is |
| `ace-editor-web-component` | `src/demo/ace/ace-web-component.js` (+ own `.d.ts`)                                       | `<ace-editor>`: the code in "How to" tabs         | as is |
| `gcp-css`                  | `src/demo/gcp/gcp-css.css`                                                                | checkboxes of the home page, look of its tooltips | as is |
| `popover-react-tooltip`    | `src/demo/popover/popover-react.d.ts` (+ `src/wc/popover/popover.css`, npm `interestfor`) | tooltips of the demo pages (copy buttons)         | as is |
| `queryparams-react`        | `src/demo/queryparams/` (`core/`, `react/`)                                               | state of the home page in the address             | as is |

`ace-web-component.js` is bundled, so `page/Code.tsx` calls `setDataMainAce(url)` instead of a script tag with
`data-main-ace`. Ace itself comes from cdnjs when the first editor gets layout (the tab is opened). The file is
in `.prettierignore` and in the ignores of ESLint.

The patches of `src/wc/` exist because the diagram lives in a shadow root and the two scripts only knew `document`. Each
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
- Placement is a class of `popover.css` given as `{ where }` (default `top`): the comment of a table `top-left`,
  of a column `left`, a note `right` of its icon (the hint "Write a note" on the same icon stays `top`).
- The tooltip of a note is at most half of the window of the browser wide and as tall as its text: the
  defaults of `noteMaxWidth` / `noteMaxHeight` are `"50vw"` and `"none"` (the user asked for both on 2026-12-12).
  The window, not the element: a popover is in the top layer, so it shows over the page whatever the size of
  the element is. A height given by the application makes it scroll.
- An icon-only button also gets `aria-label`.
- A tooltip can't be anchored to an svg element. That is why the points of a line and the bar of the selected
  line are html elements placed over the svg (`.dbd-relation-controls`), only the lines themselves are svg.
- Styles of a tooltip: `.dbd-tip` in `db-diagram.css`. Never set `display` on it (a closed popover would show).
- The Save / Load menus are a `<button popovertarget>` + `<ul popover="auto">` in the same shadow root: native.

The demos keep the three documents in three files, `data/schema.json`, `data/positions.json` and
`data/meta.json` (the last two don't have to exist: no table was moved / no note was written), through
`src/demo/files.ts` (`loadDocuments()`, `saveDocument(name, value)`, `removePositions()`), which talks to `api.ts`:
`GET /api/diagram`, `PUT /api/schema`, `PUT /api/positions`, `PUT /api/meta`, `DELETE /api/positions` (env var
`DATA_DIR` moves the directory). `schema.ts` is imported by node too (`api.ts` validates what it
writes), so it has to stay free of DOM and of not erasable syntax.

On a static host there is no `/api` (GitHub Pages answers 404): `loadDocuments()` then returns the copy of
`data/*.json` bundled when building (`import.meta.glob`, chunks loaded only in that case) and nothing is saved,
changes live as long as the page. The status line of the demo says which of the two it is. So what is in `data/`
when `xx build` runs is what the published demos show.

## The app (PWA)

`pwa/`: the component as a tool, an installable PWA for Chrome / Edge. A project is a directory of the disk
holding the JSON files of a diagram, the app reads, edits and saves them in place (File System Access API) and
remembers the projects. Published at https://stopsopa.github.io/databases/pwa/ and installed from there. The
whole design, the screens and `project.json`: `PWA.md`. For a user: `pwa/example-extension/README.md`. How to work on it day to day
and how it is released: `pwa/DEV.md`.

It is a project of its own inside of the repository (the user asked for it on 2026-12-21: everything in `pwa/`,
what it needs from the rest linked with `hardlink.ts`):

```
pwa/index.html         the page: the import map (first in <head>, keep it there), the manifest
pwa/vite.config.ts     root pwa/, static files pwa/public/, output dist/pwa/, dev port 5174, preview 4174
pwa/tsconfig.json      include ["src"]: a separate typecheck, referenced by the tsconfig.json of the root
pwa/public/            manifest.webmanifest, icons, db-diagram.js (the shim, below), sw.js (network first)
pwa/src/               the app, React. Every file starts with a comment explaining it
pwa/src/wc/ gcp/ popover/ queryparams/     HARDLINKS of src/wc/, src/demo/gcp/..., not in git
pwa/example-plain/     an example project with no extension: README.md, project.json, data/
pwa/example-extension/           an example project with an extension: the same + extension/ (types, view, css)
pwa/test/smoke.ts      the smoke test, headless Chrome through the DevTools protocol, no package
```

- **Hardlinks.** `hardlinks.md` has a row for every file of `src/wc/` and of the three skills the pages use
  (`gcp-css`, `popover-react-tooltip`, `queryparams-react`). The copies are ignored by git (`--gitignore`), by
  Prettier and by ESLint (the originals are checked). `xx hardlink`, `xx build`, `xx pwa_dev`, `xx pwa_build` and
  `pnpm build` create them. All pairs are validated together, so `build/db-diagram.js` has to exist: after
  cloning run `xx build` once. That is why the build order is: `vite.wc.config.ts`, hardlinks, `tsc -b`, the
  pages, the PWA (the pages empty `dist/`, the PWA goes to `dist/pwa/` after).
- **Why a separate tsconfig:** `pwa/src/wc/` and `src/wc/` in one program would declare `<db-diagram>` twice.
- **`project.json`** (`pwa/src/config.ts`: type, validator, the format in its top comment) is the whole setup of
  a project, in the root of its directory, every path relative to it and only downwards (`pathIssue()` of
  `fs.ts`). The browser keeps only the list: IndexedDB, `store.ts` (id, the handle, copies of name and color).
- **Documents** (`documents.ts`, `Session`): save mode per document (`auto`: 300 ms after a change, `manual`:
  the button), one queue for everything touching the disk, watching = `FileSystemObserver` + focus + every 2 s,
  all leading to one check comparing the text of each file with what the app last read or wrote. Conflicts and
  invalid files are states of a document (`DocState`), drawn as bars by `ProjectView.tsx`.
- **The extension** (`extension.ts`): `types` / `view` / `css` of `project.json`. A `.ts` is transpiled with
  `sucrase` (the one npm package added for the app, a lazy chunk) to a `.js` next to it, `view.js` is imported
  from a blob. It imports the component by the bare name `"db-diagram"`: the import map of `pwa/index.html`
  points it to `pwa/public/db-diagram.js`, a shim re-exporting `globalThis.__dbDiagram`, which `main.tsx` sets to
  the module `src/wc/index.ts`. The shim lists the runtime exports by hand: keep it in step with `index.ts`.
  A change of an extension file replaces the `<db-diagram>` element (created by hand in `ProjectView.tsx`, not
  rendered by React, for that reason).
- **The address is the state** (`queryparams-react`): `p` the open project, `e=1` its form. A directory picked
  but not a project yet is React state (a handle can't be in an address).
- **Controls**: `gcp-css` (imported by `App.tsx`; the note "imported once by Demos.tsx" in that file is about
  the demo pages, the app is another page). Tooltips: `interestfor` + `popover="hint" data-popover`, class
  `gcp-tooltip`. No `title`.
- **The examples** (`EXAMPLES` of `example.ts`: `plain` = `pwa/example-plain/`, `extension` = `pwa/example-extension/`)
  are bundled into the app as texts (`import.meta.glob` with `?raw`, its options have to be a literal): the
  dashboard writes one to a directory, the form uses the extension files of `pwa/example-extension/` as templates.
  A change of how the app works with a project changes both directories and their READMEs in the same piece of
  work. In `pwa/example-extension/` the buttons of the color of a row are moved to the hover menu of the row by its
  `theme.css` alone (the user asked for it on 2026-12-21: not in the row, next to "write a note"): it overrides
  the offsets of that menu from `db-diagram.css`, so a change of the menu there is repeated in that file.
- **The test**: `xx pwa_test`. The dialog picking a directory can't be automated, so the test puts the example
  in the private file system of the browser (OPFS, the same kind of handle) and goes on from there through the
  modules of the app (`import("/src/...")` in the page). A new feature of the app gets a check there.
- In `xx dev` (the dev server of the demos) the link "Open the app" of the tab "The app (PWA)" doesn't lead to the
  app: it has its own dev server, `xx pwa_dev`. In the build it does (`dist/pwa/`).

## Commands (xx)

`xx.ts` in the root is the menu of commands, committed and shared. A human types `xx` (menu) or `xx <name>`.
An agent has no `xx` alias, call the binary (details in the `xx` skill):

```sh
XX="${XX_BIN/#\~/$HOME}"
"$XX" --list                 # what exists
"$XX" --gen "<name>"         # the exact script, nothing is executed
FILE="$("$XX" "<name>" < /dev/null)" && /bin/bash "$FILE"
```

| Command       | What it runs                                                                                               | Notes                                                                                                                  |
| ------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `help`        | prints link to GitHub and local urls                                                                       |                                                                                                                        |
| `dev`         | `vite`                                                                                                     | dev server with HMR, http://localhost:5173                                                                             |
| `build`       | `vite build --config vite.wc.config.ts`, `hardlink`, `tsc -b`, `vite build`, the PWA, `cp -R cdn dist/cdn` | typecheck, static pages in `./dist` + `dist/cdn/db-diagram.js`, ready for any static host. What the pipeline publishes |
| `hardlink`    | `node bash/hardlink/hardlink.ts hardlinks.md --aggressive --gitignore .gitignore`                          | the files of `cdn/` linked to their originals again, see "Release"                                                     |
| `pwa_help`    | prints the addresses of the app (dev, preview, published) and its commands                                 |                                                                                                                        |
| `pwa_dev`     | hardlinks, `vite --config pwa/vite.config.ts`                                                              | dev server of the app, http://localhost:5174                                                                           |
| `pwa_build`   | hardlinks, `tsc -p pwa/tsconfig.json`, `vite build --config pwa/vite.config.ts`                            | the app alone to `./dist/pwa`                                                                                          |
| `pwa_preview` | `vite preview --config pwa/vite.config.ts`                                                                 | serves `./dist/pwa`, http://localhost:4174: the one Chrome offers to install                                           |
| `pwa_test`    | `node pwa/test/smoke.ts`                                                                                   | smoke test of the app in headless Chrome                                                                               |
| `type`        | `tsc -b`                                                                                                   | typecheck only (both tsconfigs, `noEmit`), extra arguments go to tsc (`--watch`)                                       |
| `prod`        | `node server.ts`                                                                                           | serves `./dist` + the api, doesn't build: run `build` first                                                            |
| `style:check` | `prettier --config prettier.config.ts --check .`                                                           |                                                                                                                        |
| `style:fix`   | `prettier --config prettier.config.ts --write .`                                                           |                                                                                                                        |
| `style:list`  | `prettier --config prettier.config.ts --list-different .`                                                  |                                                                                                                        |

`dev` and `build` pass extra arguments to Vite (`xx dev --port 4000`).

`package.json` scripts (`dev`, `build`, `lint`, `preview`) are what the scaffold came with (`build` = the
steps of `xx build` without copying `cdn/`: the pipeline runs it and then links and copies `cdn/` itself).
`xx` is the primary interface; ESLint is reachable only as `pnpm lint`, it is not registered in `xx`.

When adding a new way of doing something in the project (test, deploy, generate...), register it in `xx.ts`.
Rules of that file are in the `xx` skill, the important ones: leave everything above `export default` as it is,
keep the list of commands a flat literal object, escape bash variables as `\${x}`.

## Release (GitHub Pages, `cdn/`)

Every push to `main` is published by `.github/workflows/pages.yml` (Settings, Pages, Source: "GitHub Actions",
already set) to https://stopsopa.github.io/databases/: the home page, the demos, `cdn/` and the app (`pwa/`). The pipeline runs
the steps of `xx build` one by one: `pnpm install --frozen-lockfile`, `pnpm build`, the hardlinks, `cp -R cdn
dist/cdn`, upload of `dist/`. Node 24, pnpm from `packageManager` of `package.json`. There are no tests to run
before it yet.

`cdn/` is what a page with no build step loads: `https://stopsopa.github.io/databases/cdn/<file>`. Now one file:

| File                | Original              | What                                                                   |
| ------------------- | --------------------- | ---------------------------------------------------------------------- |
| `cdn/db-diagram.js` | `build/db-diagram.js` | the web component alone (`src/wc/index.ts`): one ES module, all inside |

- A file of `cdn/` is never written directly: it is a hardlink of its original, the pairs are in `hardlinks.md`
  (rules of that file: the `hardlink` skill, and its own top). `xx hardlink` links them again, `xx build` does
  it at its end, the pipeline right after `pnpm build`.
- The originals are products of the build, so `cdn/` is not in git: `--gitignore .gitignore` keeps every copy
  listed between the `# hardlink.ts` delimiters of `.gitignore`. It exists only after `xx build`, not in `xx dev`.
- To publish another file: build it (or have it) outside of `dist/`, add the pair to `hardlinks.md`, describe
  how to load it in `skills/dbdiagram-vanilla/SKILL.md` (section "Load it") and in the table above.
- That address is the one the "How to" tabs and `skills/dbdiagram-vanilla/SKILL.md` show. Don't move the file.

`skills/` holds the two skills for other projects (`npx skills add stopsopa/databases`): `dbdiagram-vanilla`
loads `cdn/db-diagram.js`, `dbdiagram-react` copies `src/wc/` and `src/dbdiagram/` with degit. They carry no
files besides `SKILL.md`.

`bash/hardlink/hardlink.ts` is a file of the `hardlink` skill, as it is: in `.prettierignore` and in the ignores
of ESLint, like `build/` and `cdn/`.

## Production server (`server.ts`)

- `node server.ts`, no build step and no flags: only erasable TypeScript syntax is allowed in it
  (`erasableSyntaxOnly` in `tsconfig.node.json` guards that, so no `enum`, `namespace`, parameter properties).
- Serves `./dist` with `express.static` (`/<slug>/` is `dist/<slug>/index.html`), anything else is 404: the
  build is static pages, there is no client side routing to fall back to.
- Env vars: `PORT` (default `3000`), `HOST` (default `0.0.0.0`).
- Exits with code 1 when `dist/index.html` doesn't exist.
- It is typechecked by `tsc -b` (so by `xx typecheck` and `xx build`), because it is listed in `include` of `tsconfig.node.json`.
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
