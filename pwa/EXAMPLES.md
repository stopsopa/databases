# Opening the example projects from the CLI

Commands for `pwa/cli/dbdiagram.ts`, run from the root of the repository. Every option:
`node pwa/cli/dbdiagram.ts --help`.

Each of the two sections goes **from the least to the most detailed command**: every step adds one thing to
the step before it.

> [!IMPORTANT]
> **Before trying each next command, make the example a new project again**, both things:
>
> 1. remove the project from the app: its dashboard, "Remove" on the card of the project (only the list of the
>    app changes, no file is touched);
> 2. delete `project.json` of the example: `rm pwa/example-plain/project.json` (or
>    `pwa/example-extension/project.json`).
>
> Everything but `--dir` only fills the form of a NEW project. A project the app already has is simply opened,
> and a `project.json` which exists is never changed by a link: with either of the two left in place the
> options of the command are ignored. Step 1 of each section is the exception: it shows the example as it is.

> [!NOTE]
> A directory the app sees for the first time has to be picked once in the dialog of the browser (its path is
> copied to the clipboard). After removing the project from the app it is "the first time" again.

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

### Before each of the next steps

> [!IMPORTANT]
> Remove "Example: plain" (or the name you gave it) from the dashboard of the app, then:
>
> ```sh
> rm -f pwa/example-plain/project.json
> ```
>
> With no `project.json` the app shows the form of a new project, filled in from the options. Pressing "Create
> the project" there writes a new `project.json`: that is why both are repeated before every step.

### 1.2 The directory: the app guesses the rest

The name is the name of the directory, the color is the first one of the palette, the JSON files are found by
their content.

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-plain
```

### 1.3 + the name of the project

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-plain \
  --name "Plain, from the cli"
```

### 1.4 + the color of the project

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

### 1.5 + the look of the diagram

`compact` (the default: small tables, straight lines) or `comfortable` (bigger tables, curves).

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-plain \
  --name "Plain, from the cli" \
  --color "#2e7d32" \
  --variant comfortable
```

### 1.6 + the file of the schema

`positions.json` and `meta.json` are still guessed: found in the directory by their content, or put next to
the schema.

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-plain \
  --name "Plain, from the cli" \
  --color "#2e7d32" \
  --variant comfortable \
  --schema data/schema.json
```

### 1.7 + the files of the positions and of the metadata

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

### 1.8 + how each file is saved: everything the form has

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

Pressing "Create the project" in the form writes `project.json` to `pwa/example-plain`: from then on it is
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

### Before each of the next steps

> [!IMPORTANT]
> Remove "Example: with an extension" (or the name you gave it) from the dashboard of the app, then:
>
> ```sh
> rm -f pwa/example-extension/project.json
> ```

### 2.2 The directory: the app guesses the documents

The files of an extension are never guessed: with this command the diagram is the one of the app as it is.

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-extension
```

### 2.3 + the name and the color of the project

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-extension \
  --name "Extension, from the cli" \
  --color "#e08a00"
```

### 2.4 + the look and the three documents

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

Each is an option of its own and can be given alone. Steps 2.5 - 2.8 add them one by one.

| Option    | File                  | What it extends                                                                                                                            |
| --------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `--css`   | `extension/theme.css` | the css of the diagram                                                                                                                     |
| `--view`  | `extension/view.ts`   | the view: `renderRow` / `renderTable` / `renderNote` / `css` exported from it                                                              |
| `--types` | `extension/types.ts`  | the format of the data stored: the types of what the project keeps with tables and columns (`extra` in the schema, `data` in the metadata) |

### 2.5 + the css: the default rows and tables, restyled

```sh
node pwa/cli/dbdiagram.ts --dir pwa/example-extension \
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
node pwa/cli/dbdiagram.ts --dir pwa/example-extension \
  --name "Extension, from the cli" \
  --color "#e08a00" \
  --schema data/schema.json \
  --positions data/positions.json \
  --meta data/meta.json \
  --view extension/view.ts
```

### 2.7 + the types: the format of the data and what draws it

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

### 2.8 The whole extension: types, view and css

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

### 2.9 Everything at once: every option of the cli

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

### Only the link

Printed, nothing is opened: to put it in a README or to give it to another tool.

```sh
node pwa/cli/dbdiagram.ts --print --dir pwa/example-plain --color "#2e7d32"
```

## Putting the examples back

The steps above replace `project.json` of the examples with the ones written by the form. To get the ones of
the repository back: remove both projects from the dashboard of the app, then

```sh
git restore pwa/example-plain/project.json pwa/example-extension/project.json
```
