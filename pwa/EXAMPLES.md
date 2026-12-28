# Opening the example projects from the CLI

Commands for `pwa/cli/dbdiagram.ts`, run from the root of the repository. Every option:
`node pwa/cli/dbdiagram.ts --help`.

Both directories already have a `project.json`, so nothing but `--dir` is needed: name, color and files come
from it. The first time the app asks to pick the directory (the path is copied to the clipboard), later the
same command opens the project right away.

## The installed app

Installed from https://stopsopa.github.io/databases/pwa/ (or from `xx pwa_preview`, http://localhost:4174).

```sh
# pwa/example-plain: project.json and data/ only
node pwa/cli/dbdiagram.ts --dir pwa/example-plain

# pwa/example-extension: with extension/ (types.ts, view.ts, theme.css)
node pwa/cli/dbdiagram.ts --dir pwa/example-extension
```

## The dev server, nothing installed

`xx pwa_dev` running (http://localhost:5174), the project opens in a tab of the default browser:

```sh
node pwa/cli/dbdiagram.ts --app http://localhost:5174/ --dir pwa/example-plain

node pwa/cli/dbdiagram.ts --app http://localhost:5174/ --dir pwa/example-extension
```

## Only the link

Prints it, opens nothing:

```sh
node pwa/cli/dbdiagram.ts --print --dir pwa/example-plain

node pwa/cli/dbdiagram.ts --print --dir pwa/example-extension
```

## From inside of the directory

`--dir` defaults to the current directory:

```sh
cd pwa/example-plain
node ../cli/dbdiagram.ts
```
