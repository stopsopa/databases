# Opening the example projects from the CLI

Commands for `pwa/cli/dbdiagram.ts`, run from the root of the repository. Every option:
`node pwa/cli/dbdiagram.ts --help`.

Each of the two sections goes **from the least to the most detailed command**: every step adds one thing to
the step before it.

> [!IMPORTANT]
> The cli alone changes no file. Options asking for other settings than `project.json` of the directory has
> (another name, color, file...) open **the form of the settings of the project with them filled in**: press
> "Save" there to write them to `project.json`, "Cancel" to open the project as it is. Options asking for what
> the project already has just open it.

> [!NOTE]
> A directory the app sees for the first time has to be picked once in the dialog of the browser (its path is
> copied to the clipboard). After that the same command opens the project right away.

> [!TIP]
> When done, `git restore pwa/example-plain/project.json pwa/example-extension/project.json` brings back the
> `project.json` of both examples as they are in the repository.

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

### 1.2 + the name of the project

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-plain \
  --name "Plain, from the cli"
```

### 1.3 + the color of the project

The theme color of the project in the app: the line under its header, the background of its name, the border
of its card on the dashboard. `#rrggbb`, quoted (`#` starts a comment in a shell), or without the `#`.

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-plain \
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

### 1.4 + the look of the diagram

`compact` (the default: small tables, straight lines) or `comfortable` (bigger tables, curves).

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-plain \
  --name "Plain, from the cli" \
  --color "#2e7d32" \
  --variant comfortable
```

### 1.5 + the file of the schema

`positions.json` and `meta.json` are still guessed: found in the directory by their content, or put next to
the schema.

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-plain \
  --name "Plain, from the cli" \
  --color "#2e7d32" \
  --variant comfortable \
  --schema data/schema.json
```

### 1.6 + the files of the positions and of the metadata

Every path of a file is relative to `--dir` and can't leave it.

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-plain \
  --name "Plain, from the cli" \
  --color "#2e7d32" \
  --variant comfortable \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json
```

### 1.7 + how each file is saved: everything the form has

`auto`: written after every change. `manual`: written when its save button (or "Save all") is pressed.

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-plain \
  --name "Plain, from the cli" \
  --color "#2e7d32" \
  --variant comfortable \
  --schema data/schema.json --schema-save manual \
  --positions data/positions.json --positions-save auto \
  --meta data/meta.json --meta-save manual
```

Pressing "Save" in the form writes all of it to `pwa/example-plain/project.json`.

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

### 2.2 + the name and the color of the project

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-extension \
  --name "Extension, from the cli" \
  --color "#e08a00"
```

### 2.3 + the look and the three documents

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-extension \
  --name "Extension, from the cli" \
  --color "#e08a00" \
  --variant compact \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json
```

### The three files of an extension

Each is an option of its own and can be given alone. Steps 2.4 - 2.7 add them one by one.

| Option    | File                  | What it extends                                                                                                                            |
| --------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `--css`   | `extension/theme.css` | the css of the diagram                                                                                                                     |
| `--view`  | `extension/view.ts`   | the view: `renderRow` / `renderTable` / `renderNote` / `css` exported from it                                                              |
| `--types` | `extension/types.ts`  | the format of the data stored: the types of what the project keeps with tables and columns (`extra` in the schema, `data` in the metadata) |

### 2.4 + the css: the default rows and tables, restyled

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-extension \
  --name "Extension, from the cli" \
  --color "#e08a00" \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json \
  --css extension/theme.css
```

### 2.5 + the view in place of the css: a custom row

The mark "PII" of a column, drawn by `view.ts`, with no css of its own.

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-extension \
  --name "Extension, from the cli" \
  --color "#e08a00" \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json \
  --view extension/view.ts
```

### 2.6 + the types: the format of the data and what draws it

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-extension \
  --name "Extension, from the cli" \
  --color "#e08a00" \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json \
  --types extension/types.ts \
  --view extension/view.ts
```

### 2.7 The whole extension: types, view and css

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-extension \
  --name "Extension, from the cli" \
  --color "#e08a00" \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json \
  --types extension/types.ts \
  --view extension/view.ts \
  --css extension/theme.css
```

### 2.8 Everything at once: every option of the cli

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-extension \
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
DBDIAGRAM_DIR=pwa/example-extension \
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

### A new window of the app

Without `--new` the window of the app which is already open takes the project. With it the project gets
a window of its own (the dashboard has the same as a button of every project: "Open in new window").

```sh
node pwa/cli/dbdiagram.ts --new --dir pwa/example-extension
```

### Only the link

Printed, nothing is opened: to put it in a README or to give it to another tool.

```sh
node pwa/cli/dbdiagram.ts --print --dir pwa/example-plain --color "#2e7d32"
```

## Putting the examples back

"Save" in the forms above changes `project.json` of the examples. To get the ones of the repository back:

```sh
git restore pwa/example-plain/project.json pwa/example-extension/project.json
```
