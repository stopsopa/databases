# databases

`<db-diagram>`: a component drawing a relational database, tables and relations between columns on an infinite
canvas, in the fashion of the designer of phpMyAdmin. Editable (drag, rename, add, relate, notes, undo, save /
load) and fully driven by three JSON documents: schema, positions, meta (notes and data of your own).

It is a web component with no framework inside, and a thin React wrapper of it, `<DbDiagram />`.

- Demos: **https://stopsopa.github.io/databases/**
- The app (PWA, install it from there in Chrome / Edge): **https://stopsopa.github.io/databases/pwa/**

## Demos and how to use it

**https://stopsopa.github.io/databases/**

Every demo there has a "How to build it" tab with the full code of that example, from scratch.

## The app

**https://stopsopa.github.io/databases/pwa/** (Chrome / Edge)

The component as a tool, installable as an app: a project is a directory of your disk with the JSON files of
a diagram, the app reads, edits and saves them in place and remembers the projects. A project can extend the
diagram with TypeScript files of its own. How: [pwa/example-extension/README.md](pwa/example-extension/README.md), the plan and the
design: [PWA.md](PWA.md).

### CLI

Opens the installed app on a project from a terminal: a link `web+dbdiagram://open?...` which the app handles.
One file, no dependencies, node >= 22.18:

```sh
curl -o dbdiagram.ts https://raw.githubusercontent.com/stopsopa/databases/main/pwa/cli/dbdiagram.ts

node dbdiagram.ts --help     # every option, its env var, examples
node dbdiagram.ts            # the project of the current directory
node dbdiagram.ts --dir ~/shop --name "Shop database" --color "#2e7d32" --schema db/schema.json
node dbdiagram.ts --print    # only prints the link
```

In a clone of this repository: `node pwa/cli/dbdiagram.ts --help`.

#### `dbdiagram.sh`: the cli as a command, from any directory

[scripts/dbdiagram.sh](scripts/dbdiagram.sh) is a proxy: it passes every argument to `pwa/cli/dbdiagram.ts` of
a clone of this repository in `~/Workspace/STOPSOPA__databases/STOPSOPA__databases` (the cli somewhere else:
its path in the env var `DBDIAGRAM_CLI`).

1. Download it to `~/.dbdiagram/dbdiagram.sh`:

```sh
mkdir -p ~/.dbdiagram
curl -fsSL -o ~/.dbdiagram/dbdiagram.sh https://raw.githubusercontent.com/stopsopa/databases/main/scripts/dbdiagram.sh
chmod +x ~/.dbdiagram/dbdiagram.sh
```

2. Register `~/.dbdiagram` in `PATH` (safe to run many times, it adds itself once).

zsh, `~/.zshrc`:

```sh
if grep -qF '# dbdiagram - https://github.com/stopsopa/databases' ~/.zshrc 2> /dev/null; then
  echo "already in ~/.zshrc, nothing added"
else
  cat <<'EEE' >> ~/.zshrc

# dbdiagram - https://github.com/stopsopa/databases
export PATH="${HOME}/.dbdiagram:${PATH}"
EEE
  echo "added to ~/.zshrc"
fi
```

bash, `~/.bashrc`:

```sh
if grep -qF '# dbdiagram - https://github.com/stopsopa/databases' ~/.bashrc 2> /dev/null; then
  echo "already in ~/.bashrc, nothing added"
else
  cat <<'EEE' >> ~/.bashrc

# dbdiagram - https://github.com/stopsopa/databases
export PATH="${HOME}/.dbdiagram:${PATH}"
EEE
  echo "added to ~/.bashrc"
fi
```

3. Open a new terminal, then from any directory:

```sh
dbdiagram.sh --help
dbdiagram.sh --dir ~/shop --name "Shop database"
```

A guide, the cli shown on the two example projects, from the simplest command to every option at once:
**[pwa/EXAMPLES.md](pwa/EXAMPLES.md)**.

- A project the app knows (by that directory, or by that name) is opened, in the window of the app which is
  already there (`--new`: in a new one). Options asking for other settings than its `project.json` has (another
  name, color, file...) open the form of its settings with them filled in: "Save" there writes them.
- A directory it doesn't know: the app shows the path and asks to pick that directory once (a page can't open
  a directory by its path, the path is copied to the clipboard to paste it in the dialog). With a `project.json`
  in it the project is opened, with none the form of a new project is shown, filled in from the options.
- Every option is also an env var (`--schema-save manual` = `DBDIAGRAM_SCHEMA_SAVE=manual`, the flag wins):

| Option                                             | What                                                           |
| -------------------------------------------------- | -------------------------------------------------------------- |
| `--name`                                           | the name of the project, also what a known project is found by |
| `--dir`                                            | its directory (default: the current one)                       |
| `--color`, `--variant`                             | `#rrggbb`, `compact` / `comfortable`                           |
| `--schema`, `--positions`, `--meta`                | the file of each document, relative to the directory           |
| `--schema-save`, `--positions-save`, `--meta-save` | `auto` / `manual`                                              |
| `--types`, `--view`, `--css`                       | the files of the extension                                     |
| `--new`                                            | a new window of the app (default: the one already open)        |
| `--app <url>`                                      | open that address of the app in the browser, no protocol       |

The link can be written by hand too, the same names with `_` for `-`:
`web+dbdiagram://open?name=Shop&dir=/Users/me/shop&schema_save=manual`.

## In short

A plain html page, nothing to install:

```html
<div style="height: 600px">
  <db-diagram></db-diagram>
</div>

<script type="module">
  import "https://stopsopa.github.io/databases/cdn/db-diagram.js";

  const diagram = document.querySelector("db-diagram");
  diagram.schemas = { version: 1, tables: [], relations: [] };
  diagram.addEventListener("schemas", (e) => console.log(e.detail));
</script>
```

React, or TypeScript with a bundler: copy the source.

```sh
npx degit stopsopa/databases/src/wc src/wc                 # the web component
npx degit stopsopa/databases/src/dbdiagram src/dbdiagram   # the React wrapper, only for React
npm install interestfor
```

## Skills for AI agents

Two skills teaching an agent how to use the component in another project:

- [dbdiagram-vanilla](skills/dbdiagram-vanilla/SKILL.md): the web component in a plain html page
- [dbdiagram-react](skills/dbdiagram-react/SKILL.md): `<DbDiagram />` in a React project

Install one of them:

```sh
npx skills add stopsopa/databases --skill dbdiagram-vanilla -a claude-code universal -y
npx skills add stopsopa/databases --skill dbdiagram-react -a claude-code universal -y
```

Install them all in one go:

```sh
npx skills add stopsopa/databases -a claude-code universal --all -y
```

## Working on this repository

[CONTEXT.md](CONTEXT.md), and for the app: [pwa/DEV.md](pwa/DEV.md)
