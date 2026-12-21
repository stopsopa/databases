# Working on the app

The design: [../PWA.md](../PWA.md). For an agent: "The app (PWA)" in [../CONTEXT.md](../CONTEXT.md).

## Day to day: a tab, nothing to install

`xx pwa_help` prints the addresses and the commands below.

```sh
xx build      # once after cloning (the hardlinks of pwa/src/ need build/db-diagram.js)
xx pwa_dev    # http://localhost:5174
```

Open http://localhost:5174 in a normal Chrome tab. **Installing is not needed to develop**: the app does the same
in a tab as in its own window (directories, saving, watching, extensions). A change of the code shows at once
(HMR), like in any Vite project.

A file of `src/wc/` is edited in `src/wc/`, never in `pwa/src/wc/` (the same file, hardlinked). When a change
there doesn't show in the app, the link broke (git checkout does that): `xx hardlink`, or restart `xx pwa_dev`.

Before pushing:

```sh
xx pwa_test       # the smoke test in headless Chrome
xx type           # typecheck of everything
pnpm lint
xx style:fix
```

## A project to work with

A project is a directory of the disk with a `project.json` in it. Three ways to get one, all from the dashboard:

- **The example, with custom types and a custom view** (the quickest start): press "Create the example in
  a directory..." and pick an empty directory, for instance a new `~/dbdiagram-example`. The app writes the files
  there and opens the project. Its source is [example/](example/) of this directory: `extension/types.ts` (a color
  kept with a column), `extension/view.ts` (the row with a color picker), `extension/theme.css`, the three JSON
  files in `data/`, and [example/README.md](example/README.md) explaining each and how to add something of your
  own.
- **A directory you already have** with `schema.json` (and `positions.json`, `meta.json`): "Add a directory" and
  pick it. The form opens with the files it found filled in, "Create the project" writes `project.json`.
- **An empty directory**: the same button. The form opens with default paths, and a starter schema is created.

Don't add `pwa/example/` of the repository itself as a project: the app would write `view.js`, `types.js` and
your edits into the repository. Let the app copy it somewhere else (the first way).

To change a project later: "Edit" in its header or on its card (the same form), or edit its `project.json` by
hand, the app watches it. To try the extension: edit `extension/view.ts` of the project in your editor and save,
the diagram is drawn again by itself.

## Each address has its own list of projects

The dashboard is kept by the browser per address. So `localhost:5174` (dev), `localhost:4174` (preview) and
`stopsopa.github.io` (published) each have a separate list: a project added in one is not in the others. The
directories are the same ones, add them again (one click, `project.json` brings the setup).

## When to install

Only to check what installing itself gives: the own window, the icon, starting with no network.

```sh
xx pwa_build
xx pwa_preview    # http://localhost:4174, Chrome offers "Install" in the address bar
```

An installed app is a window showing that address, not a copy of the code. So:

- it works only while that address answers (`xx pwa_preview` running), or from its cache when it doesn't;
- after the next `xx pwa_build` it shows the new version when it is started or reloaded (cmd + R works in the
  window too): nothing to install again;
- name and icon (`public/manifest.webmanifest`) are the exception: Chrome picks them up later by itself, or
  uninstall and install again to see them at once.

To remove it: the menu ⋮ of its window, "Uninstall", or `chrome://apps`.

## Release

Push to `main`. That is all: `.github/workflows/pages.yml` builds everything (`pnpm build`) and publishes it to
GitHub Pages, the app at **https://stopsopa.github.io/databases/pwa/**. There is no version to bump.

Who installed it from there gets the new version at the next start with a network (the service worker,
`public/sw.js`, asks the network first and uses its cache only when there is none).

Check after a release: open the address in a tab, the dashboard shows. If the pipeline failed: the "Actions" tab
of the repository on GitHub.
