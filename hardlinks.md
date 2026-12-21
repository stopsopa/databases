# Hardlinks: files published in `cdn/`, and files the PWA takes into `pwa/src/`

Config of `bash/hardlink/hardlink.ts`. Run it with `xx hardlink`
(= `NODE_OPTIONS= node bash/hardlink/hardlink.ts hardlinks.md --aggressive --gitignore .gitignore`): copies gone
stale are replaced with links. `xx build` and the pipeline (`.github/workflows/pages.yml`) run it too.

`cdn/` is the directory of files a page loads straight from GitHub Pages, with no build step and nothing to
install: `https://stopsopa.github.io/databases/cdn/<file>`. The build copies it to `dist/cdn/` as it is. Every
file in it is a hardlink of its original listed here, and every file listed here is described in the skill
`skills/dbdiagram-vanilla/SKILL.md`: a new pair means a new paragraph there (and the other way round).

The originals are products of the build (`build/`, ignored by git), so the copies are ignored by git too
(`--gitignore` keeps them listed in `.gitignore`) and exist only after `xx build`. A link breaks when the original
is replaced with a new file (every build does that): the copy keeps the old content. Run the command: the original
always wins.

(No arrow is written in this text on purpose: a line with one outside of a block is an error for `hardlink.ts`.)

Paths are relative to this file. One pair per line: original, arrow, copy, each a markdown link.

## The web component in one file

What `vite.wc.config.ts` builds from `src/wc/`: an ES module with everything inside.

<!-- prettier-ignore-start -->
[build/db-diagram.js](./build/db-diagram.js) -> [cdn/db-diagram.js](./cdn/db-diagram.js)
<!-- prettier-ignore-end -->

## The PWA: files of this project the app in `pwa/` needs

`pwa/` is a project of its own (own `vite.config.ts`, `tsconfig.json`, `index.html`): everything it is built from
is inside of it. What it takes from the rest of this repository is linked into `pwa/src/`, file by file (a hardlink
to a directory is not possible). The originals are in git, the copies are not. **A file added to, removed from or
renamed in `src/wc/` gets its row here in the same piece of work** (check: `git ls-files src/wc | wc -l` = the
number of rows of the first block).

The web component, the whole `src/wc/`:

<!-- prettier-ignore-start -->
[src/wc/db-diagram.css](./src/wc/db-diagram.css) -> [pwa/src/wc/db-diagram.css](./pwa/src/wc/db-diagram.css)
[src/wc/db-diagram.ts](./src/wc/db-diagram.ts) -> [pwa/src/wc/db-diagram.ts](./pwa/src/wc/db-diagram.ts)
[src/wc/dom.ts](./src/wc/dom.ts) -> [pwa/src/wc/dom.ts](./pwa/src/wc/dom.ts)
[src/wc/edit.ts](./src/wc/edit.ts) -> [pwa/src/wc/edit.ts](./pwa/src/wc/edit.ts)
[src/wc/icons.ts](./src/wc/icons.ts) -> [pwa/src/wc/icons.ts](./pwa/src/wc/icons.ts)
[src/wc/index.ts](./src/wc/index.ts) -> [pwa/src/wc/index.ts](./pwa/src/wc/index.ts)
[src/wc/io.ts](./src/wc/io.ts) -> [pwa/src/wc/io.ts](./pwa/src/wc/io.ts)
[src/wc/json.ts](./src/wc/json.ts) -> [pwa/src/wc/json.ts](./pwa/src/wc/json.ts)
[src/wc/layout.ts](./src/wc/layout.ts) -> [pwa/src/wc/layout.ts](./pwa/src/wc/layout.ts)
[src/wc/meta.ts](./src/wc/meta.ts) -> [pwa/src/wc/meta.ts](./pwa/src/wc/meta.ts)
[src/wc/note.ts](./src/wc/note.ts) -> [pwa/src/wc/note.ts](./pwa/src/wc/note.ts)
[src/wc/popover/modal.d.ts](./src/wc/popover/modal.d.ts) -> [pwa/src/wc/popover/modal.d.ts](./pwa/src/wc/popover/modal.d.ts)
[src/wc/popover/modal.js](./src/wc/popover/modal.js) -> [pwa/src/wc/popover/modal.js](./pwa/src/wc/popover/modal.js)
[src/wc/popover/popover.css](./src/wc/popover/popover.css) -> [pwa/src/wc/popover/popover.css](./pwa/src/wc/popover/popover.css)
[src/wc/popover/popover.ts](./src/wc/popover/popover.ts) -> [pwa/src/wc/popover/popover.ts](./pwa/src/wc/popover/popover.ts)
[src/wc/react.d.ts](./src/wc/react.d.ts) -> [pwa/src/wc/react.d.ts](./pwa/src/wc/react.d.ts)
[src/wc/row.ts](./src/wc/row.ts) -> [pwa/src/wc/row.ts](./pwa/src/wc/row.ts)
[src/wc/schema.ts](./src/wc/schema.ts) -> [pwa/src/wc/schema.ts](./pwa/src/wc/schema.ts)
[src/wc/table.ts](./src/wc/table.ts) -> [pwa/src/wc/table.ts](./pwa/src/wc/table.ts)
[src/wc/textarea/addCss.ts](./src/wc/textarea/addCss.ts) -> [pwa/src/wc/textarea/addCss.ts](./pwa/src/wc/textarea/addCss.ts)
[src/wc/textarea/textareaResize.ts](./src/wc/textarea/textareaResize.ts) -> [pwa/src/wc/textarea/textareaResize.ts](./pwa/src/wc/textarea/textareaResize.ts)
[src/wc/tips.ts](./src/wc/tips.ts) -> [pwa/src/wc/tips.ts](./pwa/src/wc/tips.ts)
[src/wc/types.ts](./src/wc/types.ts) -> [pwa/src/wc/types.ts](./pwa/src/wc/types.ts)
[src/wc/zip.ts](./src/wc/zip.ts) -> [pwa/src/wc/zip.ts](./pwa/src/wc/zip.ts)
<!-- prettier-ignore-end -->

Files of skills the pages of the app use (`gcp-css`, `popover-react-tooltip`, `queryparams-react`):

<!-- prettier-ignore-start -->
[src/demo/gcp/gcp-css.css](./src/demo/gcp/gcp-css.css) -> [pwa/src/gcp/gcp-css.css](./pwa/src/gcp/gcp-css.css)
[src/demo/gcp/gcp-tooltip.css](./src/demo/gcp/gcp-tooltip.css) -> [pwa/src/gcp/gcp-tooltip.css](./pwa/src/gcp/gcp-tooltip.css)
[src/demo/popover/popover-react.d.ts](./src/demo/popover/popover-react.d.ts) -> [pwa/src/popover/popover-react.d.ts](./pwa/src/popover/popover-react.d.ts)
[src/demo/queryparams/core/locationStore.ts](./src/demo/queryparams/core/locationStore.ts) -> [pwa/src/queryparams/core/locationStore.ts](./pwa/src/queryparams/core/locationStore.ts)
[src/demo/queryparams/core/queryParams.ts](./src/demo/queryparams/core/queryParams.ts) -> [pwa/src/queryparams/core/queryParams.ts](./pwa/src/queryparams/core/queryParams.ts)
[src/demo/queryparams/react/useQueryParams.ts](./src/demo/queryparams/react/useQueryParams.ts) -> [pwa/src/queryparams/react/useQueryParams.ts](./pwa/src/queryparams/react/useQueryParams.ts)
<!-- prettier-ignore-end -->
