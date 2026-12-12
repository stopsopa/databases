# Hardlinks: files published in `cdn/`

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
