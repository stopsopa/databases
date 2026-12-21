// github edit  : https://github.com/stopsopa/xx/edit/main/templates/xx.ts

// in order to run any xx command with custom export env var:
// (shopt -s expand_aliases; export ENVFILE=.env.ci; xx "docker up")

// 🚀 -
// ✅ -
// ⚙️  -
// 🗑️  -
// 🛑 -
// to call other xx commands from inside any xx command use:
//    shopt -s expand_aliases && source ~/.bashrc
// after that just do:
//   xx <command_name>
const S = "\\";
const GRAY = "\x1b[38;5;244m",
  BLACK = "\x1b[30m",
  RED = "\x1b[31m",
  GREEN = "\x1b[32m",
  YELLOW = "\x1b[33m",
  BLUE = "\x1b[34m",
  MAGENTA = "\x1b[35m",
  CYAN = "\x1b[36m",
  WHITE = "\x1b[37m",
  BOLD = "\x1b[1m",
  REVERSE = "\x1b[7m",
  RESET = "\x1b[0m";

const enter = `printf '\n${GREEN}Press Enter to continue (any other key exits)...${RESET}\n';old=$(stty -g);stty -icanon -echo
IFS= read -r -n1 k 2>/dev/null||IFS= read -r k;stty "$old"
[ -n "$k" ]&&exit 0;`;

const esc = `printf '\n${GREEN}Press any key to continue (Esc to exit)...${RESET}\n';old=$(stty -g);stty -icanon -echo
IFS= read -r -n1 k 2>/dev/null||IFS= read -r k;stty "$old"
[ "$k" = "$(printf '\\033')" ]&&exit 0;`;

type Command = {
  // required. Shell script, written to xx_generated.sh and executed with /bin/bash
  command: string;
  // default: name of the command. Shown under the menu for the selected row
  description?: string;
  // default: false = run straight away
  // true = ask "Run command?" first (XX_CONFIRM=false skips the question)
  confirm?: boolean;
  // default: false = executed with /bin/bash as a separate process
  // true = sourced in the current shell (cd, export, source venv/bin/activate stay after it ends)
  source?: boolean;
  // default: 0. Lower goes first: negative = top, positive = bottom
  // commands with the same order stay in the order of this file
  order?: number;
};

type Commands = Record<string, Command>;

type Ctx = {
  // arguments given after the name of the command: xx <name> [args]
  args: string[];
  // directory xx was called in. The script of the command is executed there,
  // also when this file lives somewhere else (xx --config <path>, XX_CONFIG)
  cwd: string;
  // absolute path of this file
  configPath: string;
  // absolute path of the directory of this file, to reach files living next to it:
  //   command: `/bin/bash "${ctx.configDir}/xx/tool.sh" "\${@}"`
  configDir: string;
};

export default (setup: Commands, ctx: Ctx): Commands => {
  return {
    help: {
      command: `
set -e
export NODE_OPTIONS=""

cat <<EEE

  🐙 GitHub: $(git ls-remote --get-url origin | awk '{\$1=\$1};1' | tr -d '\\n' | sed -E 's/git@github\\.com:([^/]+)\\/(.+)\\.git/https:\\/\\/github.com\\/\\1\\/\\2/g')

  dev  (vite dev server)        : http://localhost:5173
  pwa_dev (the PWA, pwa/)       : http://localhost:5174
  prod (node server.ts, ./dist) : http://localhost:\${PORT:-3000}

  published (GitHub Pages)      : https://stopsopa.github.io/databases/
    the web component, one file : https://stopsopa.github.io/databases/cdn/db-diagram.js
    the PWA, install it there   : https://stopsopa.github.io/databases/pwa/
    pipeline                    : .github/workflows/pages.yml (every push to main)

  skills:                         skills/dbdiagram-vanilla/  skills/dbdiagram-react/
    xx hardlink   link the files of cdn/ to their originals again (pairs: hardlinks.md)

EEE

      `,
      description: "Status of all things",
      source: false,
      confirm: false,
    },
    [`dev`]: {
      command: `
set -e
./node_modules/.bin/vite "\${@}"
`,
      description: `vite dev server with HMR, extra arguments are passed to vite (xx dev --port 4000)`,
    },
    [`build`]: {
      command: `
set -e
export NODE_OPTIONS=""

# the web component in one file: build/db-diagram.js
./node_modules/.bin/vite build --config vite.wc.config.ts

# = xx hardlink. cdn/: its files = their originals again (the build above replaced them).
# pwa/src/: what the PWA takes from the rest of the repository. Before the typecheck: the PWA needs them
node bash/hardlink/hardlink.ts hardlinks.md --aggressive --gitignore .gitignore

# typecheck
./node_modules/.bin/tsc -b

# the static pages: dist/
./node_modules/.bin/vite build "\${@}"

# the PWA: dist/pwa/ (after the pages: their build empties dist/)
./node_modules/.bin/vite build --config pwa/vite.config.ts

# cdn/ is published with the pages: https://stopsopa.github.io/databases/cdn/
rm -rf dist/cdn
cp -R cdn dist/cdn

cat <<EEE

  ${GREEN}dist/ is ready${RESET} - serve it with: xx prod

EEE
`,
      description: `typecheck (tsc -b) and build to ./dist: the static pages + cdn/db-diagram.js (the web component in one file: built to build/, linked to cdn/ (hardlinks.md), copied to dist/cdn/). What GitHub Actions publish. Extra arguments are passed to the first vite build`,
    },
    [`hardlink`]: {
      command: `
set -e
export NODE_OPTIONS=""
cd "${ctx.configDir}"

# hardlinks.md: pairs "original -> copy". The copies are the files of cdn/, what a page loads straight from
# GitHub Pages (https://stopsopa.github.io/databases/cdn/, described in skills/dbdiagram-vanilla/SKILL.md).
# The originals are products of the build (build/): run "xx build" first, which also runs this at its end.
# Run it after adding a pair to hardlinks.md.
# --aggressive: a stale copy is replaced with the link (the original always wins); without it such copy is an error.
# --gitignore: the copies are products of the build too, every one of them is kept listed in .gitignore
# node runs the .ts directly: nothing to transpile. Extra arguments go to it (--help lists them)
node bash/hardlink/hardlink.ts hardlinks.md --aggressive --gitignore .gitignore "\${@}"
`,
      description: `make the files of cdn/ hardlinks of their originals in build/ again, stale copies replaced. Pairs in hardlinks.md  [bash/hardlink/hardlink.ts hardlinks.md --aggressive --gitignore .gitignore]`,
    },
    [`pwa_help`]: {
      command: `
set -e

cat <<EEE

  The PWA (pwa/), how to work on it: pwa/DEV.md

  xx pwa_dev      dev server, a normal tab is enough  : http://localhost:5174
  xx pwa_preview  the built one, the one to install   : http://localhost:4174   (builds everything first)
  published (every push to main), installed from here : https://stopsopa.github.io/databases/pwa/

  xx pwa_build    typecheck + build to ./dist/pwa
  xx pwa_test     smoke test in headless Chrome
  xx pwa_stop     stops the dev and preview servers of the PWA (when one was left behind)

  Each of the three addresses keeps its own list of projects.

EEE
`,
      description: `the PWA: its addresses (dev, preview, published) and its commands`,
      source: false,
      confirm: false,
    },
    [`pwa_dev`]: {
      command: `
set -e
export NODE_OPTIONS=""

# what pwa/src/ takes from the rest of the repository (hardlinks.md)
node bash/hardlink/hardlink.ts hardlinks.md --aggressive --gitignore .gitignore > /dev/null

./node_modules/.bin/vite --config pwa/vite.config.ts "\${@}"
`,
      description: `the PWA (pwa/): vite dev server with HMR, http://localhost:5174. Runs "hardlink" first (needs build/db-diagram.js: run "build" once after cloning). Extra arguments are passed to vite`,
    },
    [`pwa_build`]: {
      command: `
set -e
export NODE_OPTIONS=""

node bash/hardlink/hardlink.ts hardlinks.md --aggressive --gitignore .gitignore > /dev/null

./node_modules/.bin/tsc -p pwa/tsconfig.json

./node_modules/.bin/vite build --config pwa/vite.config.ts "\${@}"

cat <<EEE

  ${GREEN}dist/pwa/ is ready${RESET} - serve it with: xx pwa_preview

EEE
`,
      description: `the PWA alone: typecheck and build to ./dist/pwa ("build" does it too, with everything else)`,
    },
    [`pwa_preview`]: {
      command: `
set -e
export NODE_OPTIONS=""

# Every build first, each time (the user asked for it on 2026-12-21): what is served is what the sources are
# now, never a build somebody forgot to repeat. The same steps as "build", in the same order

# the web component in one file: build/db-diagram.js
./node_modules/.bin/vite build --config vite.wc.config.ts

# = xx hardlink: cdn/ and what pwa/src/ takes from the rest of the repository
node bash/hardlink/hardlink.ts hardlinks.md --aggressive --gitignore .gitignore

# typecheck
./node_modules/.bin/tsc -b

# the static pages: dist/
./node_modules/.bin/vite build

# the PWA: dist/pwa/ (after the pages: their build empties dist/)
./node_modules/.bin/vite build --config pwa/vite.config.ts

# cdn/ is published with the pages
rm -rf dist/cdn
cp -R cdn dist/cdn

./node_modules/.bin/vite preview --config pwa/vite.config.ts "\${@}"
`,
      description: `runs every build (the same as "build"), then serves the built PWA (./dist/pwa), http://localhost:4174: the one Chrome offers to install, with the service worker. Extra arguments are passed to vite preview`,
    },
    [`pwa_stop`]: {
      command: `
set -e
export NODE_OPTIONS=""
cd "${ctx.configDir}"

# Stops every vite of the PWA of THIS repository (pwa_dev, pwa_preview, also ones started with other ports and
# left behind): a second "vite preview" of one project refuses to start while the first one lives.
# Found by the command line, kept only when the process works in this directory (another clone is left alone)
ROOT="$(pwd -P)"
FOUND="0"
for PID in $(pgrep -f "vite.*--config pwa/vite.config.ts" || true); do
  CWD="$(lsof -a -p "\${PID}" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p')"
  if [ "\${CWD}" = "\${ROOT}" ]; then
    echo "stopping PID \${PID}: $(ps -p "\${PID}" -o command= | cut -c1-140)"
    kill "\${PID}"
    FOUND="1"
  fi
done

if [ "\${FOUND}" = "0" ]; then
  echo "no vite of the PWA is running"
fi
`,
      description: `stops the dev and preview servers of the PWA of this repository (all of them, whatever the port)`,
      confirm: false,
    },
    [`pwa_test`]: {
      command: `
set -e
export NODE_OPTIONS=""
node pwa/test/smoke.ts
`,
      description: `smoke test of the PWA in headless Chrome (pwa/test/smoke.ts): the example project created, drawn with its extension, saved, watched. Env var CHROME: path of the browser`,
    },
    [`type`]: {
      command: `
set -e
./node_modules/.bin/tsc -b "\${@}"
`,
      description: `typecheck only (tsc -b, both tsconfigs, nothing is emitted), extra arguments are passed to tsc (xx typecheck --watch)`,
    },
    [`prod`]: {
      command: `
set -e
node server.ts
`,
      description: `static server of ./dist (run "build" first), env vars: PORT (default 3000), HOST (default 0.0.0.0)`,
    },
    [`style:check`]: {
      command: `
set -e
./node_modules/.bin/prettier --config prettier.config.ts --check .
      `,
      confirm: false,
    },
    [`style:fix`]: {
      command: `
set -e

cat <<EEE

./node_modules/.bin/prettier --config prettier.config.ts --write .

EEE
./node_modules/.bin/prettier --config prettier.config.ts --write .
`,
      confirm: false,
    },
    [`style:list`]: {
      command: `
set -e
./node_modules/.bin/prettier --config prettier.config.ts --list-different .
`,
      confirm: false,
    },
    ...setup,
  };
};
