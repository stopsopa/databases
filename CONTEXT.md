# CONTEXT

Quick orientation for an AI agent starting work in this repository. It describes how the project is wired. The application is
`<DbDiagram />`, a component drawing a relational database from JSON, and a demo of it (see "Application" below).

Repository: https://github.com/stopsopa/databases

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

`src/dbdiagram/` is self-contained (no dependencies besides React), every file starts with a comment explaining it:

| File            | What it is                                                                                         |
| --------------- | -------------------------------------------------------------------------------------------------- |
| `schema.ts`     | The spec of both JSON documents (`DbSchema`, `DbPositions`) as types + runtime validators of them. |
| `layout.ts`     | Pure geometry: cascade layout of tables without a position, bounding corner, lines of relations.   |
| `edit.ts`       | Pure functions for every change of the schema the UI can make.                                     |
| `DbDiagram.tsx` | The component: `schema`, `positions` props in, `onSchemaChange`, `onPositionsChange` events out.   |
| `DbDiagram.css` | Its styles, scoped under `.dbd`.                                                                   |

The demo (`src/App.tsx`) keeps the two documents in two files, `data/schema.json` and `data/positions.json`
(the second one doesn't exist until a table was moved), through `api.ts`: `GET /api/diagram`, `PUT /api/schema`,
`PUT /api/positions`, `DELETE /api/positions`. `schema.ts` is imported by node too (`api.ts` validates what it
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
