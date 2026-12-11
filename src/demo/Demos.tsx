/**
 * The home page of the application: the list of demos of <DbDiagram /> (src/dbdiagram/), and the page of the
 * demo which was picked.
 *
 *   #/           the list
 *   #/<slug>     one demo, with a bar on the top to go back
 *
 * The address is in the hash, so it works wherever the build is served from, with no setup of the server.
 *
 * Adding a demo:
 *   1. create src/demo/<directory named after its purpose>/Demo<Name>.tsx, with a default export of a component
 *      which fills its parent (the page gives it all the room under the bar). Files only this demo needs
 *      (css, custom rows...) go to the same directory.
 *   2. add it to DEMOS below, with a title which says what it presents: the list is nothing more than
 *      links with these titles. Each demo is loaded only when it is opened (lazy).
 */

import { lazy, Suspense, useEffect, useState } from "react";
import type { ComponentType, LazyExoticComponent } from "react";
import "./Demos.css";

type Demo = {
  // the address: #/<slug>
  slug: string;
  // the text of the link on the list: says what the demo presents
  title: string;
  component: LazyExoticComponent<ComponentType>;
};

const DEMOS: Demo[] = [
  {
    slug: "disk",
    title: "Diagram kept in JSON files on the disk (schema, positions, notes), with a live JSON editor",
    component: lazy(() => import("./disk/DemoDisk.tsx")),
  },
  {
    slug: "wc",
    title: "The web component <db-diagram>: properties in, events out, custom row and css injected (no React inside)",
    component: lazy(() => import("./wc/DemoWc.tsx")),
  },
  {
    slug: "colors",
    title: "Web component with an extended type: a color in the metadata of every column, picked in a custom row",
    component: lazy(() => import("./colors/DemoColors.tsx")),
  },
];

const read = () => window.location.hash.replace(/^#\/?/, "");

export default function Demos() {
  const [slug, setSlug] = useState(read);

  useEffect(() => {
    const onChange = () => setSlug(read());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const demo = DEMOS.find((d) => d.slug === slug);

  if (demo) {
    const Page = demo.component;
    return (
      <div className="demos-page">
        <nav className="demos-bar">
          <a href="#/">← Demos</a>
          <span>{demo.title}</span>
        </nav>
        <div className="demos-body">
          <Suspense fallback={<p className="demos-loading">loading...</p>}>
            <Page />
          </Suspense>
        </div>
      </div>
    );
  }

  return (
    <main className="demos">
      <h1>DbDiagram</h1>
      <p className="demos-lead">Demos of the component drawing a relational database from JSON.</p>
      {slug && <p className="demos-missing">There is no demo "{slug}".</p>}
      <ul>
        {DEMOS.map((d) => (
          <li key={d.slug}>
            <a href={`#/${d.slug}`}>{d.title}</a>
          </li>
        ))}
      </ul>
    </main>
  );
}
