#!/usr/bin/env node
/**
 * dbdiagram: opens the DbDiagram app (the PWA of ../) on a project, from a terminal.
 *
 * Why: the app works with directories of the disk, and a terminal is where one usually stands in such
 * a directory. This script builds a link web+dbdiagram://open?... (the format: ../src/link.ts) from its
 * arguments and hands it to the system, which starts the installed app as the handler of that protocol.
 *
 * One file with no dependencies, on purpose: it can be downloaded alone and run by node (>= 22.18, which runs
 * TypeScript as it is):
 *
 *   curl -o dbdiagram.ts https://raw.githubusercontent.com/stopsopa/databases/main/pwa/cli/dbdiagram.ts
 *
 * What it does:
 *   1. reads every option from its flag, then from its env var (the flag wins), `--dir` defaults to the
 *      current directory. With no name given, the name of project.json of the directory is taken: the app
 *      finds a project it already has by its name, and then asks for nothing;
 *   2. builds the link;
 *   3. opens it: `open` on macOS, `xdg-open` on linux, `rundll32` on Windows. With `--print` it only prints it.
 *
 * What happens in the app: a project it knows (by that directory, or by that name) is opened, in the window
 * of the app which is already there (`--new`: in a new one). Options asking for other settings than its
 * project.json has open the form of its settings with them filled in, to be saved by hand. For any other
 * directory the app shows the path and asks to pick that directory once (a page can't open a directory by its
 * path), then shows the form of a new project filled in from the options.
 *
 * Examples:
 *
 *   node dbdiagram.ts --help
 *       prints the options, their env vars and these examples
 *
 *   node dbdiagram.ts
 *       opens the project of the current directory
 *
 *   node dbdiagram.ts --dir ~/shop --name "Shop database" --color "#2e7d32" --schema db/schema.json
 *       opens the project of ~/shop. When it is not a project yet: the form of a new one with the name, the
 *       color and the file of the schema filled in
 *
 *   DBDIAGRAM_VARIANT=comfortable DBDIAGRAM_META_SAVE=manual node dbdiagram.ts
 *       the same options given as env vars
 *
 *   node dbdiagram.ts --new
 *       the project in a new window of the app, the windows which are open stay as they are
 *
 *   node dbdiagram.ts --print
 *       prints the link and opens nothing, to put it in a README or to give it to another tool
 *
 *   node dbdiagram.ts --app http://localhost:5174/
 *       no protocol and no installed app: opens that address of the app in the default browser (the dev server)
 *
 * The options are OPTIONS below: KEEP IN STEP with ../src/link.ts, the README and ../../PWA.md.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const PROTOCOL = "web+dbdiagram";

// flag: --<flag>, also the parameter of the link (with "_" for "-") and the env var DBDIAGRAM_<FLAG>
const OPTIONS = [
  {
    flag: "name",
    value: "<text>",
    help: "the name of the project (default: the one of project.json of the directory)",
  },
  { flag: "dir", value: "<path>", help: "the directory of the project (default: the current directory)" },
  { flag: "color", value: "<#rrggbb>", help: "the color of the project in the app" },
  { flag: "variant", value: "<look>", help: 'the look of the diagram: "compact" or "comfortable"' },
  { flag: "schema", value: "<file>", help: "the file of the schema, relative to the directory" },
  { flag: "positions", value: "<file>", help: "the file of the positions" },
  { flag: "meta", value: "<file>", help: "the file of the metadata (notes, colors of rows)" },
  { flag: "schema-save", value: "<mode>", help: 'how the schema is saved: "auto" or "manual"' },
  { flag: "positions-save", value: "<mode>", help: "the same for the positions" },
  { flag: "meta-save", value: "<mode>", help: "the same for the metadata" },
  { flag: "types", value: "<file>", help: "the extension: a .ts file with the types of the project" },
  { flag: "view", value: "<file>", help: "the extension: a .ts file exporting renderRow / renderTable / ..." },
  { flag: "css", value: "<file>", help: "the extension: a .css file, the css of the diagram" },
];

const envName = (flag: string) => `DBDIAGRAM_${flag.toUpperCase().replaceAll("-", "_")}`;

function help(): string {
  const width = Math.max(...OPTIONS.map((option) => `--${option.flag} ${option.value}`.length));
  const envWidth = Math.max(...OPTIONS.map((option) => envName(option.flag).length));
  const rows = OPTIONS.map((option) => {
    const left = `--${option.flag} ${option.value}`.padEnd(width);
    return `  ${left}  ${envName(option.flag).padEnd(envWidth)}  ${option.help}`;
  });
  return `
dbdiagram: opens the DbDiagram app on a project

  node dbdiagram.ts [options]

The app has to be installed (Chrome / Edge): https://stopsopa.github.io/databases/pwa/
The first link asks to let the app handle "${PROTOCOL}://" links.

Options, each also as an env var (the flag wins):

  ${"flag".padEnd(width)}  ${"env var".padEnd(envWidth)}
${rows.join("\n")}

  --app <url>   open this address of the app in the default browser, instead of the installed app
                (no protocol needed), for example http://localhost:5174/
  --new         a new window of the app for the project (env var DBDIAGRAM_NEW=1). Without it the window
                of the app which is already open takes the project
  --print       print the link, open nothing
  -h, --help    this text

What the app does with the link:

  a project it knows (by the directory, or by the name)   opened
  a directory it doesn't know                             the app shows the path and asks to pick that
                                                          directory, once for a directory: a browser gives
                                                          a page no directory without the user picking it.
                                                          With a project.json in it the project
                                                          is opened, with none the form of a new project is
                                                          shown, filled in from the options

A project which exists and options asking for other settings than its project.json has: the form of
its settings is shown with them filled in, "Save" there writes them. The cli alone changes no file.

Examples:

  node dbdiagram.ts
  node dbdiagram.ts --dir ~/shop --name "Shop database" --color "#2e7d32" --schema db/schema.json
  DBDIAGRAM_VARIANT=comfortable DBDIAGRAM_META_SAVE=manual node dbdiagram.ts
  node dbdiagram.ts --new
  node dbdiagram.ts --print
  node dbdiagram.ts --app http://localhost:5174/
`;
}

function fail(text: string): never {
  console.error(`dbdiagram.ts error: ${text}\n\nnode dbdiagram.ts --help   lists the options`);
  process.exit(1);
}

function read() {
  const options: Record<string, { type: "string" | "boolean"; short?: string }> = {
    app: { type: "string" },
    print: { type: "boolean" },
    new: { type: "boolean" },
    help: { type: "boolean", short: "h" },
  };
  for (const option of OPTIONS) options[option.flag] = { type: "string" };
  try {
    return parseArgs({ options, allowPositionals: false }).values;
  } catch (e) {
    return fail((e as Error).message);
  }
}

const values = read();

if (values.help) {
  console.log(help());
  process.exit(0);
}

const params = new URLSearchParams();
for (const option of OPTIONS) {
  const given = values[option.flag] ?? process.env[envName(option.flag)];
  let value = typeof given === "string" ? given.trim() : "";
  // the app can't resolve a path: it gets the absolute one
  if (option.flag === "dir") value = path.resolve(value || ".");
  if (value) params.set(option.flag.replaceAll("-", "_"), value);
}

// the name of a project which exists: what the app finds it by when it never got a link with this directory
function nameOf(dir: string): string | undefined {
  try {
    const config = JSON.parse(fs.readFileSync(path.join(dir, "project.json"), "utf8"));
    return typeof config?.name === "string" && config.name.trim() ? config.name.trim() : undefined;
  } catch {
    return undefined;
  }
}

if (!params.has("name")) {
  const name = nameOf(params.get("dir")!);
  if (name) params.set("name", name);
}

if (values.new || process.env.DBDIAGRAM_NEW === "1") params.set("window", "new");

const link = `${PROTOCOL}://open?${params}`;

let target = link;
if (typeof values.app === "string") {
  let address: URL;
  try {
    address = new URL(values.app);
  } catch {
    fail(`--app: "${values.app}" is not an address`);
  }
  address.searchParams.set("link", link);
  target = address.href;
}

if (values.print) {
  console.log(target);
  process.exit(0);
}

// what opens an address with its handler on each system
const OPENERS: Record<string, [string, string[]]> = {
  darwin: ["open", []],
  win32: ["rundll32", ["url.dll,FileProtocolHandler"]],
};
const [command, args] = OPENERS[process.platform] ?? ["xdg-open", []];

const child = spawn(command, [...args, target], { stdio: "inherit" });
child.on("error", (e) => fail(`"${command}" could not be run (${e.message}). The link:\n\n${target}`));
child.on("exit", (code) => {
  if (code) {
    fail(
      `"${command}" ended with code ${code}: is the app installed, from https://stopsopa.github.io/databases/pwa/ ? The link:\n\n${target}`,
    );
  }
});
