# Working on the app

**Browsers:** Chrome and Edge work as they are. **Brave: after turning one flag on.** Brave ships with the File
System Access API turned off, and without it the app can't open a directory (it shows its "open it in Chrome"
page). Set `brave://flags/#file-system-access-api` to "Enabled" and restart the browser: that is all it takes.
Checked with the smoke test, which passes in Brave with the API on:
`CHROME="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" CHROME_ARGS="--enable-features=FileSystemAccessAPI" xx pwa_test`.
Picking a real directory and installing were not tried in Brave. Firefox and Safari: no.

The design: [../PWA.md](../PWA.md). For an agent: [CONTEXT.md](CONTEXT.md).

## Day to day: a tab, nothing to install

`xx pwa_help` prints the addresses and the commands below.

```sh
xx build      # once after cloning (the hardlinks of pwa/src/ need build/db-diagram.js)
xx pwa_dev    # http://localhost:5174
```

Open http://localhost:5174 in a normal Chrome tab. **Installing is not needed to develop**: the app does the same
in a tab as in its own window (directories, saving, watching, extensions). A change of the code shows at once
(HMR), like in any Vite project.

### Changing the diagram component itself

The component lives in `src/wc/` (the root of the repository). The app has it under `pwa/src/wc/`, but that is
not a second copy: every file there is a hardlink, a second name of the same file on the disk.

- **Edit the component in `src/wc/`.** The app picks the change up at once, because it is the same file.
- **Don't edit under `pwa/src/wc/`.** It is ignored by git, Prettier and ESLint, so nothing checks what you do
  there.

Sometimes a link breaks: `git checkout`, `git pull` or `git stash` replace a file of `src/wc/` with a new one,
and `pwa/src/wc/` keeps pointing at the old content. What you then see: you change something in `src/wc/`, the
demos (`xx dev`) show it, the app doesn't. The fix is to link the files again, any of:

```sh
xx hardlink    # only that
xx pwa_dev     # does it when it starts, so restarting the dev server is enough
```

The same goes for the three other linked directories of `pwa/src/`: `gcp/`, `popover/`, `queryparams/` (their
originals are in `src/demo/`). The list of all pairs: [../hardlinks.md](../hardlinks.md).

Before pushing:

```sh
xx pwa_test       # the smoke test in headless Chrome
xx type           # typecheck of everything
pnpm lint
xx style:fix
```

## A project to work with

A project is a directory of the disk with a `project.json` in it. Three ways to get one, all from the dashboard:

- **An example** (the quickest start): the dashboard has two, each with a button writing it to an empty directory
  you pick (for instance a new `~/dbdiagram-example`) and opening it:
  - **the plain one**, [example-plain/](example-plain/): the three JSON files in `data/` and `project.json`,
    nothing else;
  - **with an extension**, [example-extension/](example-extension/): the same + `extension/types.ts` (a color kept with a column),
    `extension/view.ts` (the button picking it, in the menu of a hovered row) and `extension/theme.css`.

  Each has a `README.md` explaining its files, the second one also how to add something of your own.

- **A directory you already have** with `schema.json` (and `positions.json`, `meta.json`): "Add a directory" and
  pick it. The form opens with the files it found filled in, "Create the project" writes `project.json`.
- **An empty directory**: the same button. The form opens with default paths, and a starter schema is created.

Adding `pwa/example-extension/` of the repository itself as a project also works, and is handy for working on the example:
mind that everything you do in the app is then written into the repository (moved tables, colors, and the
generated `view.js` / `types.js`), and that this directory is what the dashboard hands out as the example.

To change a project later: "Edit" in its header or on its card (the same form), or edit its `project.json` by
hand, the app watches it. To try the extension: edit `extension/view.ts` of the project in your editor and save,
the diagram is drawn again by itself.

## Links and the CLI

`web+dbdiagram://...` is handled only by the installed app. To try a link with the dev server, no installing:

```sh
node pwa/cli/dbdiagram.ts --help
node pwa/cli/dbdiagram.ts --app http://localhost:5174/ --dir pwa/example-plain
```

The second one opens `http://localhost:5174/?link=...` in the default browser: what the installed app is given
by the browser. With the real protocol: `xx pwa_preview`, install the app from http://localhost:4174, then the
same command without `--app`. When more than one installed app handles the protocol (preview and published),
the browser asks which one.

## Each address has its own list of projects

The dashboard is kept by the browser per address. So `localhost:5174` (dev), `localhost:4174` (preview) and
`stopsopa.github.io` (published) each have a separate list: a project added in one is not in the others. The
directories are the same ones, add them again (one click, `project.json` brings the setup).

## When to install

Only to check what installing itself gives: the own window, the icon, starting with no network.

```sh
xx pwa_preview    # builds everything, then http://localhost:4174: Chrome offers "Install" in the address bar
```

An installed app is a window showing that address, not a copy of the code. So:

- it works only while that address answers (`xx pwa_preview` running), or from its cache when it doesn't;
- after the next `xx pwa_build` it shows the new version when it is started or reloaded (cmd + R works in the
  window too): nothing to install again;
- name and icon (`public/manifest.webmanifest`) are the exception: Chrome picks them up later by itself, or
  uninstall and install again to see them at once.

"Found another Vite preview process for this project": a server of the app was left running. `xx pwa_stop` stops
all of them (dev and preview, whatever the port).

To remove it: the menu ⋮ of its window, "Uninstall", or `chrome://apps`.

## Release

Push to `main`. That is all: `.github/workflows/pages.yml` builds everything (`pnpm build`) and publishes it to
GitHub Pages, the app at **https://stopsopa.github.io/databases/pwa/**. There is no version to bump.

Who installed it from there gets the new version at the next start with a network (the service worker,
`public/sw.js`, asks the network first and uses its cache only when there is none).

Check after a release: open the address in a tab, the dashboard shows. If the pipeline failed: the "Actions" tab
of the repository on GitHub.
