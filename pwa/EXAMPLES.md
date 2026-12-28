# Opening the example projects from the CLI

Commands for `pwa/cli/dbdiagram.ts`, run from the root of the repository. Every option:
`node pwa/cli/dbdiagram.ts --help`.

Each of the two sections goes **from the least to the most detailed command**: every step adds one thing to
the step before it.

Two things to know before reading the commands:

- **Everything but `--dir` only fills the form of a NEW project**: a directory with no `project.json`. Both
  examples have one, and a `project.json` which exists is never changed by a link. So step 1 of each section
  works on the example as it is, and the steps after it are shown on a copy of the example without its
  `project.json`.
- **A directory the app sees for the first time has to be picked once** in the dialog of the browser (its path
  is copied to the clipboard). After that the same command opens the project right away.

## 1. `pwa/example-plain`

The three JSON files in `data/` and `project.json`, no extension.

### 1.1 The directory, nothing else

Name, color, look, files and save modes are read by the app from `project.json` of the directory.

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-plain
```

From inside of the directory even that is not needed, `--dir` defaults to the current directory:

```sh
cd pwa/example-plain
node ../cli/dbdiagram.ts
cd ../..
```

### The copy for the next steps

No `project.json` in it, so the app shows the form of a new project, filled in from the options:

```sh
mkdir -p /tmp/dbd-plain
cp -R pwa/example-plain/data /tmp/dbd-plain/data
```

### 1.2 The directory: the app guesses the rest

The name is the name of the directory, the color is the first one of the palette, the JSON files are found by
their content.

```sh
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-plain
```

### 1.3 + the name of the project

```sh
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-plain \
  --name "Plain, from the cli"
```

### 1.4 + the color of the project

The theme color of the project in the app: the line under its header, the background of its name, the border
of its card on the dashboard. `#rrggbb`, quoted (`#` starts a comment in a shell), or without the `#`.

```sh
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-plain \
  --name "Plain, from the cli" \
  --color "#2e7d32"
```

The colors the form offers, any other can be given too:

| Color     |        | Color     |        |
| --------- | ------ | --------- | ------ |
| `#1a73e8` | blue   | `#8e24aa` | purple |
| `#2e7d32` | green  | `#00838f` | teal   |
| `#e08a00` | orange | `#6d4c41` | brown  |
| `#d93025` | red    | `#546e7a` | grey   |

### 1.5 + the look of the diagram

`compact` (the default: small tables, straight lines) or `comfortable` (bigger tables, curves).

```sh
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-plain \
  --name "Plain, from the cli" \
  --color "#2e7d32" \
  --variant comfortable
```

### 1.6 + the file of the schema

`positions.json` and `meta.json` are still guessed: found in the directory by their content, or put next to
the schema.

```sh
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-plain \
  --name "Plain, from the cli" \
  --color "#2e7d32" \
  --variant comfortable \
  --schema data/schema.json
```

### 1.7 + the files of the positions and of the metadata

Every path of a file is relative to `--dir` and can't leave it.

```sh
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-plain \
  --name "Plain, from the cli" \
  --color "#2e7d32" \
  --variant comfortable \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json
```

### 1.8 + how each file is saved: everything the form has

`auto`: written after every change. `manual`: written when its save button (or "Save all") is pressed.

```sh
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-plain \
  --name "Plain, from the cli" \
  --color "#2e7d32" \
  --variant comfortable \
  --schema data/schema.json --schema-save manual \
  --positions data/positions.json --positions-save auto \
  --meta data/meta.json --meta-save manual
```

Pressing "Create the project" in the form writes `project.json` to `/tmp/dbd-plain`: from then on it is
a project, and only `--dir` matters (step 1.1).

## 2. `pwa/example-extension`

The same plus `extension/`: `types.ts`, `view.ts`, `theme.css`.

### 2.1 The directory, nothing else

The files of the extension are named in its `project.json` too.

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-extension
```

```sh
cd pwa/example-extension
node ../cli/dbdiagram.ts
cd ../..
```

### The copy for the next steps

```sh
mkdir -p /tmp/dbd-extension
cp -R pwa/example-extension/data /tmp/dbd-extension/data
cp -R pwa/example-extension/extension /tmp/dbd-extension/extension
```

### 2.2 The directory: the app guesses the documents

The files of an extension are never guessed: with this command the diagram is the one of the app as it is.

```sh
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-extension
```

### 2.3 + the name and the color of the project

```sh
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-extension \
  --name "Extension, from the cli" \
  --color "#e08a00"
```

### 2.4 + the look and the three documents

```sh
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-extension \
  --name "Extension, from the cli" \
  --color "#e08a00" \
  --variant compact \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json
```

### The three files of an extension

Each is an option of its own and can be given alone. Steps 2.5 - 2.8 add them one by one.

| Option    | File                  | What it extends                                                                                                                            |
| --------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `--css`   | `extension/theme.css` | the css of the diagram                                                                                                                     |
| `--view`  | `extension/view.ts`   | the view: `renderRow` / `renderTable` / `renderNote` / `css` exported from it                                                              |
| `--types` | `extension/types.ts`  | the format of the data stored: the types of what the project keeps with tables and columns (`extra` in the schema, `data` in the metadata) |

### 2.5 + the css: the default rows and tables, restyled

```sh
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-extension \
  --name "Extension, from the cli" \
  --color "#e08a00" \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json \
  --css extension/theme.css
```

### 2.6 + the view in place of the css: a custom row

The mark "PII" of a column, drawn by `view.ts`, with no css of its own.

```sh
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-extension \
  --name "Extension, from the cli" \
  --color "#e08a00" \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json \
  --view extension/view.ts
```

### 2.7 + the types: the format of the data and what draws it

```sh
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-extension \
  --name "Extension, from the cli" \
  --color "#e08a00" \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json \
  --types extension/types.ts \
  --view extension/view.ts
```

### 2.8 The whole extension: types, view and css

```sh
node pwa/cli/dbdiagram.ts --dir /tmp/dbd-extension \
  --name "Extension, from the cli" \
  --color "#e08a00" \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json \
  --types extension/types.ts \
  --view extension/view.ts \
  --css extension/theme.css
```

### 2.9 Everything at once: every option of the cli

```sh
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
```

The files of an extension are code and they run in the app: the form shows them before anything is saved. How
to write your own: [example-extension/README.md](example-extension/README.md).

## 3. Other ways of giving the same

They work with every command above.

### Env vars in place of flags

Every flag has one: `--schema-save` is `DBDIAGRAM_SCHEMA_SAVE`. A flag wins over its env var.

```sh
DBDIAGRAM_DIR=/tmp/dbd-extension \
DBDIAGRAM_NAME="Extension, from the cli" \
DBDIAGRAM_COLOR="#e08a00" \
DBDIAGRAM_SCHEMA=data/schema.json \
DBDIAGRAM_VIEW=extension/view.ts \
node pwa/cli/dbdiagram.ts
```

### The dev server in place of the installed app

`xx pwa_dev` running (http://localhost:5174), nothing installed: the address is opened in the default browser.

```sh
node pwa/cli/dbdiagram.ts --app http://localhost:5174/ --dir pwa/example-plain
```

### Only the link

Printed, nothing is opened: to put it in a README or to give it to another tool.

```sh
node pwa/cli/dbdiagram.ts --print --dir pwa/example-plain --color "#2e7d32"
```

## Starting again

A copy which became a project (its `project.json` was written) ignores the options from then on. To try them
again: remove the project from the dashboard of the app ("Remove from the list") and delete the copy.

```sh
rm -rf /tmp/dbd-plain /tmp/dbd-extension
```
