/**
 * The tab "The app (PWA)" of the home page: what the app in pwa/ is, where it is and how to install it.
 * The app is a build of its own (pwa/vite.config.ts, dist/pwa/), this page only links to it: in "xx dev" the
 * link doesn't lead to it (the app has its own dev server, "xx pwa_dev"), in the build and published it does.
 * More: "The app (PWA)" in CONTEXT.md, pwa/DEV.md.
 */
import "./Pwa.css";

const REPOSITORY = "https://github.com/stopsopa/databases/tree/main/pwa";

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
    </div>
  );
}
