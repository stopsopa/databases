/**
 * The tab "The app (PWA)" of the home page: what the app in pwa/ is, where it is and how to install it.
 * The app is a build of its own (pwa/vite.config.ts, dist/pwa/), this page only links to it: in "xx dev" the
 * link doesn't lead to it (the app has its own dev server, "xx pwa_dev"), in the build and published it does.
 * More: "The app (PWA)" in CONTEXT.md, pwa/DEV.md.
 */
import "./Pwa.css";
import "../page/HowTo.css";
import { Code } from "../page/Code.tsx";

const REPOSITORY = "https://github.com/stopsopa/databases/tree/main/pwa";

// the section "The cli as a command": the same snippets as in "CLI" of README.md, keep them in sync
const CLI_DOWNLOAD = `mkdir -p ~/.dbdiagram
curl -fsSL -o ~/.dbdiagram/dbdiagram.sh https://raw.githubusercontent.com/stopsopa/databases/main/scripts/dbdiagram.sh
chmod +x ~/.dbdiagram/dbdiagram.sh`;

function cliPathOf(rc: string) {
  return `if grep -qF '# dbdiagram - https://github.com/stopsopa/databases' ${rc} 2> /dev/null; then
  echo "already in ${rc}, nothing added"
else
  cat <<'EEE' >> ${rc}

# dbdiagram - https://github.com/stopsopa/databases
export PATH="\${HOME}/.dbdiagram:\${PATH}"
EEE
  echo "added to ${rc}"
fi`;
}

const CLI_USE = `dbdiagram.sh --help
dbdiagram.sh --dir ~/shop --name "Shop database"`;

// the icon of the app (the drawing of pwa/public/icon.svg), for the label of the tab and the heading
export function PwaIcon() {
  return (
    <svg className="demos-icon" viewBox="0 0 512 512" role="img" aria-label="DbDiagram app">
      <rect width="512" height="512" rx="96" fill="#1a73e8" />
      <path d="M176 214 C 256 214, 256 330, 336 330" fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" />
      <rect x="72" y="120" width="168" height="188" rx="16" fill="#fff" />
      <rect x="72" y="120" width="168" height="52" rx="16" fill="#c6dafc" />
      <rect x="96" y="196" width="120" height="14" rx="7" fill="#1a73e8" />
      <rect x="96" y="232" width="88" height="14" rx="7" fill="#9bbcf3" />
      <rect x="96" y="268" width="104" height="14" rx="7" fill="#9bbcf3" />
      <rect x="272" y="236" width="168" height="156" rx="16" fill="#fff" />
      <rect x="272" y="236" width="168" height="52" rx="16" fill="#c6dafc" />
      <rect x="296" y="312" width="120" height="14" rx="7" fill="#1a73e8" />
      <rect x="296" y="348" width="88" height="14" rx="7" fill="#9bbcf3" />
    </svg>
  );
}

export default function Pwa(props: { home: string }) {
  return (
    <div className="pwa-tab">
      <h2>
        <PwaIcon />
        The DbDiagram app
      </h2>
      <p>
        The component as a tool, a PWA: a project is a directory of your disk with the JSON files of a diagram. The app
        reads, edits and saves them in place, watches them for changes made outside, and remembers your projects. A
        project can extend the diagram with TypeScript files of its own (types, rendering of rows and tables, css).
      </p>
      {/* the markup of the gcp-css skill: a link looking like a button has the class on itself */}
      <p>
        <a className="gcp-css" href={`${props.home}pwa/`} data-testid="pwa-open">
          Open the app
        </a>
      </p>
      <h3>Install it</h3>
      <ol>
        <li>Open the app in Chrome or Edge (the button above).</li>
        <li>
          Click the "Install" icon on the right of the address bar (or the menu ⋮, "Cast, save and share", "Install page
          as app").
        </li>
      </ol>
      <p>
        Installing is optional: it works the same in a tab. Brave: turn on{" "}
        <code>brave://flags/#file-system-access-api</code> first. Firefox and Safari can't work with directories of the
        disk.
      </p>
      <h3>Example projects</h3>
      <ul>
        <li>
          <a href={`${REPOSITORY}/example-plain`}>The plain one</a>: the three JSON files and <code>project.json</code>
        </li>
        <li>
          <a href={`${REPOSITORY}/example-extension`}>With an extension</a>: own types, a custom row and css, and a
          README explaining how to write yours
        </li>
      </ul>
      <p>The dashboard of the app can write each of them to a directory you pick.</p>
      <h3>The cli as a command: dbdiagram.sh</h3>
      <p>
        The cli (<code>pwa/cli/dbdiagram.ts</code>) opens the app on a project from a terminal.{" "}
        <a href="https://github.com/stopsopa/databases/blob/main/scripts/dbdiagram.sh">scripts/dbdiagram.sh</a> is a
        proxy to it: it passes every argument to the cli of a clone of the repository in{" "}
        <code>~/Workspace/STOPSOPA__databases/STOPSOPA__databases</code> (the cli somewhere else: its path in the env
        var <code>DBDIAGRAM_CLI</code>). With it in <code>PATH</code> the command works from any directory.
      </p>
      <ol>
        <li>
          Download it to <code>~/.dbdiagram/dbdiagram.sh</code>:
          <Code pad file="download: ~/.dbdiagram/dbdiagram.sh" lang="sh" value={CLI_DOWNLOAD} />
        </li>
        <li>
          Register <code>~/.dbdiagram</code> in <code>PATH</code> (safe to run many times, it adds itself once):
          <Code pad file="zsh: ~/.zshrc" lang="sh" value={cliPathOf("~/.zshrc")} />
          <Code pad file="bash: ~/.bashrc" lang="sh" value={cliPathOf("~/.bashrc")} />
        </li>
        <li>
          Open a new terminal, then from any directory:
          <Code pad file="use: from any directory" lang="sh" value={CLI_USE} />
          More examples, from the simplest command to every option at once:{" "}
          {/* the link of the gcp-css skill: a plain <a> inside a .gcp-css area (the class on the <a> is a button) */}
          <span className="gcp-css">
            <a
              href="https://github.com/stopsopa/databases/blob/main/pwa/EXAMPLES.md"
              target="_blank"
              rel="noreferrer"
              data-testid="pwa-cli-examples"
            >
              pwa/EXAMPLES.md
            </a>
          </span>
        </li>
      </ol>
      {/*
        Why it is here: the browser applies a new manifest to an installed app late, or never. It happened on
        2026-12-28: the published manifest had "protocol_handlers" and the installed app still didn't handle the links
      */}
      <hr />
      <h3>Emergency procedure: reinstall the app</h3>
      <p>
        When the installed app doesn't do what the published one does. The usual case: a link{" "}
        <code>web+dbdiagram://...</code> (or the cli, <code>node dbdiagram.ts</code>) ends with "No application knows
        how to open URL". The installed app is then an old one: the browser didn't take the new version of it yet.
        Installing it again does.
      </p>
      <ol>
        <li>Close every window of the installed app.</li>
        <li>
          In Chrome go to <code>chrome://apps</code> (Edge: <code>edge://apps</code>): type it in the address bar.
        </li>
        <li>Right click "DbDiagram" there and choose "Uninstall".</li>
        <li>
          In the dialog leave "Also clear data from Chrome" <strong>not ticked</strong>, then confirm. This way the list
          of your projects stays. The directories of the projects are never touched.
        </li>
        <li>Open the app in a tab (the button "Open the app" above) and reload the page once.</li>
        <li>Install it again, as described in "Install it" above.</li>
        <li>
          Open the link (or run the cli) again. The browser asks once whether the app may open such links: allow it.
        </li>
      </ol>
    </div>
  );
}
