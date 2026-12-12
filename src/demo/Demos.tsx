/**
 * The pages of the application: the list of demos of <DbDiagram /> (src/dbdiagram/) on the home page, and
 * the page of one demo. Every page is a static html file of its own (no router, no hash in the address):
 *
 *   index.html           <div id="root">                    the list
 *   <slug>/index.html    <div id="root" data-demo="<slug>">   one demo, with a bar on the top to go back
 *
 * All of them load src/main.tsx, which gives the value of data-demo here. The links between the pages are
 * relative (<slug>/ and ../), so the build works from any directory of any static host.
 *
 * Adding a demo:
 *   1. create src/demo/<directory named after its purpose>/Demo<Name>.tsx, with a default export of a component
 *      which fills its parent (the page gives it all the room under the bar). Files only this demo needs
 *      (css, custom rows...) go to the same directory.
 *   2. add it to DEMOS below, with a title which says what it presents: the list is nothing more than
 *      links with these titles. Each demo is loaded only when it is opened (lazy).
 *   3. create its page: copy disk/index.html of the root of the repository to <slug>/index.html, change
 *      data-demo and <title>, and add the slug to DEMOS in vite.config.ts (the pages of the build).
 */

import { lazy, Suspense } from "react";
import type { ComponentType, LazyExoticComponent } from "react";
import "./Demos.css";

type Demo = {
  // the address: <slug>/, and the value of data-demo in <slug>/index.html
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

// demo: the slug the html of the page gave (data-demo), nothing on the home page
export default function Demos(props: { demo?: string }) {
  const slug = props.demo;
  const demo = DEMOS.find((d) => d.slug === slug);

  if (demo) {
    const Page = demo.component;
    return (
      <div className="demos-page">
        <nav className="demos-bar">
          <a href="../">← Demos</a>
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

  // a page of a demo which is not in DEMOS is one level deeper than the home page
  const home = slug ? "../" : "";

  return (
    <main className="demos">
      <h1>DbDiagram</h1>
      <p className="demos-lead">Demos of the component drawing a relational database from JSON.</p>
      {slug && <p className="demos-missing">There is no demo "{slug}".</p>}
      <ul>
        {DEMOS.map((d) => (
          <li key={d.slug}>
            <a href={`${home}${d.slug}/`}>{d.title}</a>
          </li>
        ))}
      </ul>
    </main>
  );
}
