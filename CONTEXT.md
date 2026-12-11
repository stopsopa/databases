# CONTEXT

Quick orientation for an AI agent starting work in this repository. It describes how the project is wired.
The application is `<DbDiagram />`, a component drawing a relational database from JSON, and a demo of it
(see "Application" below).

Repository: https://github.com/stopsopa/databases

## Rules for an AI agent working here

- **Keep this file up to date.** It is the structure information for future AI conversations. Whenever a change
  makes something here stale or adds something a newcomer has to know (new file or directory, new command, new
  prop / event / field of the JSON documents, new convention), update this file in the same piece of work.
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
  main.tsx            mounts <App /> in #root, in StrictMode
  App.tsx, *.css      demo of the component: loads/saves the JSON files through api.ts
  dbdiagram/          the component, see "Application"
  popover/            files of the popover-react-tooltip skill, copied as they are (not formatted by Prettier)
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

`src/dbdiagram/` is self-contained (it needs only React, `src/popover/` and the `interestfor` package), every file starts with a comment explaining it:

| File            | What it is                                                                                         |
| --------------- | -------------------------------------------------------------------------------------------------- |
| `schema.ts`     | The spec of both JSON documents (`DbSchema`, `DbPositions`) as types + runtime validators of them. |
| `layout.ts`     | Pure geometry: cascade layout, bounding corner, lines of relations and the points they are led by. |
| `edit.ts`       | Pure functions for every change of the schema the UI can make.                                     |
| `DbDiagram.tsx` | The component: `schema`, `positions` props in, `onSchemaChange`, `onPositionsChange` events out.   |
| `DbDiagram.css` | Its styles, scoped under `.dbd`.                                                                   |

How the component works (details are in the top comment of `DbDiagram.tsx`):

- Two JSON documents in, two events out. `schema` (`DbSchema`: tables, columns, relations) is controlled by the
  parent, the component never keeps its own copy. `positions` (`DbPositions`) is optional: without it tables are
  laid out in a cascade and the component remembers the positions itself.
- Tables and columns are identified by name, there are no ids. Renaming cascades to relations and positions.
- `DbPositions.tables[name]` is `{ x, y, bezier? }`. `bezier` holds the points the lines of relations are led
  through by hand, kept on the table with the foreign key: `[{ column, to: { table, column }, points: [{ x, y }] }]`,
  absolute canvas coordinates. Points follow a table being dragged (`shiftRoutes()` in `layout.ts`).
- Every change of the documents goes through `apply()` in `DbDiagram.tsx`: it validates, records one step of the
  undo / redo history (kept inside of the component) and emits. A new operation has to go through it too.
- Heights of the parts of a table are constants in `layout.ts` shared with the css as variables: lines are
  calculated from them, only the width of a table is measured in the DOM.
- A column has `default` (optional, any of string, number, boolean, null), independent from `nullable`.
  `parseDefault()` / `formatDefault()` in `edit.ts` translate between it and the text typed in the UI.

### Tooltips

Hints are tooltips of the `popover-react-tooltip` skill, never the `title` attribute:

- `src/popover/` holds the files of the skill (`popover.css`, `popover.js`, `popover.d.ts`, `popover-react.d.ts`),
  copied unchanged and listed in `.prettierignore`. The polyfill is the npm package `interestfor`. All three are
  imported by `DbDiagram.tsx` itself (not by `main.tsx`), so the component stays self-contained.
- A `<button>` gets `interestfor={id}`, any other element `{...hint(id)}` (`popoverTarget` + `data-popover-hover`).
  An icon-only button also gets `aria-label`.
- Texts used in many places are in the `TIPS` object in `DbDiagram.tsx`, rendered once per instance by `<Tips />`
  and shared by id (`tid` + key). Texts of one table (comments, colors) are `<Tip>` elements next to their anchor.
- A tooltip can't be anchored to an svg element. That is why the points of a line and the bar of the selected line
  are html elements placed over the svg (`.dbd-relation-controls`), only the lines themselves are svg.
- Styles of a tooltip: `.dbd-tip` in `DbDiagram.css`. Never set `display` on it (a closed popover would show).

The demo (`src/App.tsx`) keeps the two documents in two files, `data/schema.json` and `data/positions.json`
(the second one doesn't exist until a table was moved), through `api.ts`: `GET /api/diagram`, `PUT /api/schema`,
`PUT /api/positions`, `DELETE /api/positions` (env var `DATA_DIR` moves the directory). `schema.ts` is imported by node too (`api.ts` validates what it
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
- `allowImportingTsExtensions`: imports carry the real extension (`import App from "./App.tsx"`). In node code it is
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
