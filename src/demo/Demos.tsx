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
 *   2. add it to its group in GROUPS below (the component as it is / extending it), with a title which says
 *      what it presents: the list is nothing more than links with these titles. Each demo is loaded only when
 *      it is opened (lazy).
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
  // Short facts about the demo shown after the link, each in the color of its category (Demos.css):
  //   note    a remark ("nothing is injected")
  //   limit   a limitation, something which can stop the technique from being used ("not in every browser"):
  //           red, with a red bulb on its left
  //   scope   what the demo sets up it for: once for all instances / for each instance separately
  //   group   it can be limited to a group of instances, and by what of the tag
  //   lang    what it is written in: html, css / js / css, js
  // Never write them into the title in brackets
  tags?: Tag[];
  component: LazyExoticComponent<ComponentType>;
};

type Tag = { kind: "note" | "limit" | "scope" | "group" | "lang"; text: string };

// the tags of a demo: after its link on the list and after its title on its page
function Tags(props: { tags?: Tag[] }) {
  return props.tags?.map((tag) => (
    <span key={tag.kind} className={`demos-tag demos-tag-${tag.kind}`}>
      {tag.text}
    </span>
  ));
}

// The home page lists the demos in groups, which are levels: first the component used as it is, only then
// what can be added to it. A demo of the first group adds nothing of its own to the component (no custom
// row / table, no css, no data of its own in the schema or in the metadata): the moment it does, it belongs to the second one.
// Inside of a group: the web component first, the React component after it, because <DbDiagram /> is
// a wrapper of <db-diagram>, the web component is the thing itself.
type Group = {
  title: string;
  lead: string;
  demos: Demo[];
};

const GROUPS: Group[] = [
  {
    title: "The component as it is",
    lead: "Give it the JSON documents, collect what changed. Nothing is added to the component.",
    demos: [
      {
        slug: "wc",
        title: "The web component as it is: <db-diagram>, properties in, events out (no React, no build step)",
        component: lazy(() => import("./wc/DemoWc.tsx")),
      },
      {
        slug: "disk",
        title: "The React component as it is: <DbDiagram />, documents in JSON files on the disk, a live JSON editor",
        component: lazy(() => import("./disk/DemoDisk.tsx")),
      },
    ],
  },
  {
    title: "Extending the component",
    lead: "The next level. These are examples where we extend the component: data of our own in the schema (extra) or in the metadata (data), rows drawn by our code, css of our own.",
    demos: [
      {
        slug: "wc-custom",
        title:
          "The web component extended: a star in schema.json (extra of a column), a custom row and custom css, in plain JavaScript",
        component: lazy(() => import("./wc-custom/DemoWcCustom.tsx")),
      },
      {
        slug: "colors",
        title:
          "The web component extended, with TypeScript: a typed color in meta.json (data of a column), picked in a custom row",
        component: lazy(() => import("./colors/DemoColors.tsx")),
      },
      {
        slug: "stars",
        title:
          "The React component extended: a star in schema.json (extra of a column), a row written as a React component",
        component: lazy(() => import("./stars/DemoStars.tsx")),
      },
    ],
  },
  {
    title: "Styling: every way css gets into the component",
    lead: "The diagram is a shadow root, the css of the page doesn't reach its inside. One small demo per technique, the declarative ones first, then the ones involving JavaScript, in each those giving control over groups of instances on the top: the same theme every time, only the way it gets in differs. Each for the web component and for React. After every link: if the technique is set up once for all instances on the page or for each instance separately, if it can be limited to a group of instances (by a class or an attribute of the tag), and what it is written in (html, css: declarative, no JavaScript involved; js: JavaScript only; css, js: a css file which JavaScript loads and hands to the component).",
    demos: [
      // The order, the same for every new one: what is declarative (html, css) first, then what involves
      // JavaScript. Inside of each: techniques done once for all instances which can be limited to a group of
      // them, then once for all with no groups, and at the end what is done for each instance separately.
      // Ties: the web component before React
      {
        slug: "css-wc-page",
        title: "Web component: the css of the page, --dbd-* variables and ::part()",
        tags: [
          { kind: "note", text: "nothing is injected" },
          { kind: "scope", text: "once for all instances" },
          { kind: "group", text: "groups: by class or attribute" },
          { kind: "lang", text: "html, css" },
        ],
        component: lazy(() => import("./css/wc/DemoCssWcPage.tsx")),
      },
      {
        slug: "css-react-page",
        title: "React: the css of the page, --dbd-* variables and ::part()",
        tags: [
          { kind: "note", text: "nothing is injected" },
          { kind: "scope", text: "once for all instances" },
          { kind: "group", text: "groups: by class" },
          { kind: "lang", text: "html, css" },
        ],
        component: lazy(() => import("./css/react/DemoCssReactPage.tsx")),
      },
      {
        slug: "css-wc-sheet",
        title: "Web component: one CSSStyleSheet created once, shared by every diagram",
        tags: [
          { kind: "scope", text: "once for all instances" },
          { kind: "group", text: "groups: by class or attribute" },
          { kind: "lang", text: "js" },
        ],
        component: lazy(() => import("./css/wc/DemoCssWcSheet.tsx")),
      },
      {
        slug: "css-wc-inline",
        title: "Web component: a css file bundled as text (?inline), one stylesheet made of it",
        tags: [
          { kind: "scope", text: "once for all instances" },
          { kind: "group", text: "groups: by class or attribute" },
          { kind: "lang", text: "css, js" },
        ],
        component: lazy(() => import("./css/wc/DemoCssWcInline.tsx")),
      },
      {
        slug: "css-wc-fetch",
        title: "Web component: a css file fetched once, one stylesheet made of it",
        tags: [
          { kind: "scope", text: "once for all instances" },
          { kind: "group", text: "groups: by class or attribute" },
          { kind: "lang", text: "css, js" },
        ],
        component: lazy(() => import("./css/wc/DemoCssWcFetch.tsx")),
      },
      {
        slug: "css-wc-module",
        title: "Web component: a css file imported as a CSS module script",
        tags: [
          { kind: "limit", text: "not in every browser" },
          { kind: "scope", text: "once for all instances" },
          { kind: "group", text: "groups: by class or attribute" },
          { kind: "lang", text: "css, js" },
        ],
        component: lazy(() => import("./css/wc/DemoCssWcModule.tsx")),
      },
      {
        slug: "css-react-sheet",
        title: "React: one CSSStyleSheet created once, shared by every diagram",
        tags: [
          { kind: "scope", text: "once for all instances" },
          { kind: "group", text: "groups: by class" },
          { kind: "lang", text: "js" },
        ],
        component: lazy(() => import("./css/react/DemoCssReactSheet.tsx")),
      },
      {
        slug: "css-react-inline",
        title: "React: a css file bundled as text (?inline), one stylesheet made of it",
        tags: [
          { kind: "scope", text: "once for all instances" },
          { kind: "group", text: "groups: by class" },
          { kind: "lang", text: "css, js" },
        ],
        component: lazy(() => import("./css/react/DemoCssReactInline.tsx")),
      },
      {
        slug: "css-react-fetch",
        title: "React: a css file fetched once, one stylesheet made of it",
        tags: [
          { kind: "scope", text: "once for all instances" },
          { kind: "group", text: "groups: by class" },
          { kind: "lang", text: "css, js" },
        ],
        component: lazy(() => import("./css/react/DemoCssReactFetch.tsx")),
      },
      {
        slug: "css-react-module",
        title: "React: a css file imported as a CSS module script",
        tags: [
          { kind: "limit", text: "not in every browser" },
          { kind: "scope", text: "once for all instances" },
          { kind: "group", text: "groups: by class" },
          { kind: "lang", text: "css, js" },
        ],
        component: lazy(() => import("./css/react/DemoCssReactModule.tsx")),
      },
      {
        slug: "css-wc-string",
        title: "Web component: css injected as a string",
        tags: [
          { kind: "scope", text: "for each instance separately" },
          { kind: "lang", text: "js" },
        ],
        component: lazy(() => import("./css/wc/DemoCssWcString.tsx")),
      },
      {
        slug: "css-react-string",
        title: "React: css injected as a string",
        tags: [
          { kind: "scope", text: "for each instance separately" },
          { kind: "lang", text: "js" },
        ],
        component: lazy(() => import("./css/react/DemoCssReactString.tsx")),
      },
    ],
  },
];

const DEMOS = GROUPS.flatMap((group) => group.demos);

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
          <Tags tags={demo.tags} />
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
      {GROUPS.map((group) => (
        <section key={group.title}>
          <h2>{group.title}</h2>
          <p className="demos-group-lead">{group.lead}</p>
          <ul>
            {group.demos.map((d) => (
              <li key={d.slug}>
                <a href={`${home}${d.slug}/`}>{d.title}</a>
                {/* the tags go under the link, on a line of their own */}
                {d.tags && <br />}
                <Tags tags={d.tags} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
