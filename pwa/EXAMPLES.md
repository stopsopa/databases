# Opening the example projects from the CLI

Commands for `pwa/cli/dbdiagram.ts`, run from the root of the repository. Every option:
`node pwa/cli/dbdiagram.ts --help`.

Two things to know before reading the commands:

- **The options naming files and looks only fill the form of a NEW project**: a directory with no
  `project.json`. Both examples have one, and a `project.json` which exists is never changed by a link. So the
  commands "pointing to the directory only" work on the examples as they are, and the commands "pointing to
  individual files" are shown on a copy of the example without its `project.json`.
- **A directory the app sees for the first time has to be picked once** in the dialog of the browser (its path
  is copied to the clipboard). After that the same command opens the project right away.

To any command below can be added:

| Added                          | What changes                                                                   |
| ------------------------------ | ------------------------------------------------------------------------------ |
| `--print`                      | the link is printed, nothing is opened                                         |
| `--app http://localhost:5174/` | no installed app: that address is opened in the browser (`xx pwa_dev` running) |

## 1. `pwa/example-plain`

The three JSON files in `data/` and `project.json`, no extension.

### Pointing to the directory only

Name, color, look, files and save modes are read by the app from `project.json` of the directory.

```sh
# the directory given
node pwa/cli/dbdiagram.ts --dir pwa/example-plain

# from inside of it: --dir defaults to the current directory
cd pwa/example-plain
node ../cli/dbdiagram.ts
cd ../..

# the same as an env var
DBDIAGRAM_DIR=pwa/example-plain node pwa/cli/dbdiagram.ts

# by its name: for a project the app already has, found by the name
node pwa/cli/dbdiagram.ts --dir pwa/example-plain --name "Example: plain"

# the dev server in place of the installed app
node pwa/cli/dbdiagram.ts --app http://localhost:5174/ --dir pwa/example-plain

# only the link
node pwa/cli/dbdiagram.ts --print --dir pwa/example-plain
```

### Pointing to individual files

A copy with no `project.json`, so the app shows the form of a new project filled in from the options:

```sh
mkdir -p /tmp/dbd-plain
cp -R pwa/example-plain/data /tmp/dbd-plain/data
```

```sh
# the three files, each named
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-plain \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json

# only the schema: positions.json and meta.json are guessed by the app (found in the directory by their
# content, or put next to the schema)
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-plain --schema data/schema.json

# everything what the form has: name, color, look, files, how each file is saved
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-plain \
  --name "Plain, from the cli" \
  --color "#2e7d32" \
  --variant comfortable \
  --schema data/schema.json --schema-save manual \
  --positions data/positions.json --positions-save auto \
  --meta data/meta.json --meta-save manual

# the same with env vars
DBDIAGRAM_DIR=/tmp/dbd-plain \
DBDIAGRAM_NAME="Plain, from the cli" \
DBDIAGRAM_SCHEMA=data/schema.json \
DBDIAGRAM_SCHEMA_SAVE=manual \
node pwa/cli/dbdiagram.ts
```

Every path of a file is relative to `--dir` and can't leave it. Pressing "Create the project" in the form writes
`project.json` to `/tmp/dbd-plain`: from then on it is a project, and only `--dir` matters.

## 2. `pwa/example-extension`

The same plus `extension/`: `types.ts`, `view.ts`, `theme.css`.

### Pointing to the directory only

The files of the extension are named in its `project.json` too, nothing more is needed.

```sh
# the directory given
node pwa/cli/dbdiagram.ts --dir pwa/example-extension

# from inside of it
cd pwa/example-extension
node ../cli/dbdiagram.ts
cd ../..

# the same as an env var
DBDIAGRAM_DIR=pwa/example-extension node pwa/cli/dbdiagram.ts

# by its name
node pwa/cli/dbdiagram.ts --dir pwa/example-extension --name "Example: with an extension"

# the dev server in place of the installed app
node pwa/cli/dbdiagram.ts --app http://localhost:5174/ --dir pwa/example-extension

# only the link
node pwa/cli/dbdiagram.ts --print --dir pwa/example-extension
```

### Pointing to individual files

A copy with no `project.json`:

```sh
mkdir -p /tmp/dbd-extension
cp -R pwa/example-extension/data /tmp/dbd-extension/data
cp -R pwa/example-extension/extension /tmp/dbd-extension/extension
```

```sh
# the three documents, no extension: the diagram of the app as it is
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-extension \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json
```

### Injecting the extension

Three options, each a file of the directory, each can be given alone:

| Option    | File                  | What it extends                                                                                                                            |
| --------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `--types` | `extension/types.ts`  | the format of the data stored: the types of what the project keeps with tables and columns (`extra` in the schema, `data` in the metadata) |
| `--view`  | `extension/view.ts`   | the view: `renderRow` / `renderTable` / `renderNote` / `css` exported from it                                                              |
| `--css`   | `extension/theme.css` | the css of the diagram                                                                                                                     |

```sh
# the whole extension: types, view and css
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-extension \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json \
  --types extension/types.ts \
  --view extension/view.ts \
  --css extension/theme.css

# only the view: a custom row (the mark "PII" of a column), with no css of its own
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-extension --schema data/schema.json --view extension/view.ts

# only the css: the default rows and tables, restyled
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-extension --schema data/schema.json --css extension/theme.css

# the types and the view: the format of the data and what draws it
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-extension --schema data/schema.json \
  --types extension/types.ts \
  --view extension/view.ts

# everything at once, with the name, the color and the save modes
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-extension \
  --name "Extension, from the cli" \
  --color "#e08a00" \
  --variant compact \
  --schema data/schema.json --schema-save auto \
  --positions data/positions.json --positions-save auto \
  --meta data/meta.json --meta-save manual \
  --types extension/types.ts \
  --view extension/view.ts \
  --css extension/theme.css

# the same extension with env vars
DBDIAGRAM_DIR=/tmp/dbd-extension \
DBDIAGRAM_SCHEMA=data/schema.json \
DBDIAGRAM_TYPES=extension/types.ts \
DBDIAGRAM_VIEW=extension/view.ts \
DBDIAGRAM_CSS=extension/theme.css \
node pwa/cli/dbdiagram.ts
```

The files of an extension are code and they run in the app: the form shows them before anything is saved. How
to write your own: [example-extension/README.md](example-extension/README.md).

## Starting again

A copy which became a project (its `project.json` was written) ignores the options from then on. To try them
again: remove the project from the dashboard of the app ("Remove from the list") and delete the copy.

```sh
rm -rf /tmp/dbd-plain /tmp/dbd-extension
```
