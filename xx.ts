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
  prod (node server.ts, ./dist) : http://localhost:\${PORT:-3000}

  published (GitHub Pages)      : https://stopsopa.github.io/databases/
    the web component, one file : https://stopsopa.github.io/databases/cdn/db-diagram.js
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

# typecheck
./node_modules/.bin/tsc -b

# the static pages: dist/
./node_modules/.bin/vite build "\${@}"

# the web component in one file: build/db-diagram.js
./node_modules/.bin/vite build --config vite.wc.config.ts

# cdn/: its files = their originals again (the build above replaced them), = xx hardlink
node bash/hardlink/hardlink.ts hardlinks.md --aggressive --gitignore .gitignore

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
