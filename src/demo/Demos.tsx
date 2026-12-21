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
// the gcp-css skill: the look of the checkboxes of the filter. Imported here and nowhere else
import "./gcp/gcp-css.css";
// the look of the tooltips (class "gcp-tooltip"): a file of this project, see its top comment
import "./gcp/gcp-tooltip.css";
// the popover-react-tooltip skill (./popover/popover-react.d.ts): placement of the tooltips of the demo pages,
// the same file the diagram has in its shadow root, and the polyfill of interestfor
import "../wc/popover/popover.css";
import "interestfor";
import { Icon } from "./Icon.tsx";
import type { IconName, Shown } from "./Icon.tsx";
import Install from "./install/Install.tsx";
import Pwa, { PwaIcon } from "./pwa/Pwa.tsx";
import { createUseQueryParams } from "./queryparams/react/useQueryParams.ts";
import { Tab, Tabs } from "./tabs/Tabs.tsx";
import "./tabs/vanilla-tabs.css";
import "./Demos.css";

type Demo = {
  // the address: <slug>/, and the value of data-demo in <slug>/index.html
  slug: string;
  // What the demo is written with, shown as an icon before its link: "js" is the web component used with
  // plain JavaScript (no framework), "react" the React component
  icon: IconName;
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
        icon: "js",
        title: "The web component as it is: <db-diagram>, properties in, events out (no React, no build step)",
        component: lazy(() => import("./wc/DemoWc.tsx")),
      },
      {
        slug: "variant-wc",
        icon: "js",
        title:
          'The web component, the alternative look: <db-diagram variant="comfortable">, bigger tables and curved lines instead of the compact default',
        component: lazy(() => import("./variant/DemoVariantWc.tsx")),
      },
      {
        slug: "disk",
        icon: "react",
        title: "The React component as it is: <DbDiagram />, documents in JSON files on the disk, a live JSON editor",
        component: lazy(() => import("./disk/DemoDisk.tsx")),
      },
      {
        slug: "variant-react",
        icon: "react",
        title:
          'The React component, the alternative look: <DbDiagram variant="comfortable" />, bigger tables and curved lines instead of the compact default',
        component: lazy(() => import("./variant/DemoVariantReact.tsx")),
      },
    ],
  },
  {
    title: "Extending the component",
    lead: "The next level. These are examples where we extend the component: data of our own in the schema (extra) or in the metadata (data), rows drawn by our code, css of our own.",
    demos: [
      {
        slug: "wc-custom",
        icon: "js",
        title:
          "The web component extended: a star in schema.json (extra of a column), a custom row and custom css, in plain JavaScript",
        component: lazy(() => import("./wc-custom/DemoWcCustom.tsx")),
      },
      {
        slug: "colors",
        icon: "js",
        title:
          "The web component extended, with TypeScript: a typed color in meta.json (data of a column), picked in a custom row",
        component: lazy(() => import("./colors/DemoColors.tsx")),
      },
      {
        slug: "stars",
        icon: "react",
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
        icon: "js",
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
        icon: "react",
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
        icon: "js",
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
        icon: "js",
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
        icon: "js",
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
        icon: "js",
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
        icon: "react",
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
        icon: "react",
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
        icon: "react",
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
        icon: "react",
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
        icon: "js",
        title: "Web component: css injected as a string",
        tags: [
          { kind: "scope", text: "for each instance separately" },
          { kind: "lang", text: "js" },
        ],
        component: lazy(() => import("./css/wc/DemoCssWcString.tsx")),
      },
      {
        slug: "css-react-string",
        icon: "react",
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
          <Icon icon={demo.icon} />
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

  return <List home={home} missing={slug} />;
}

// the two kinds of demos and of skills, by their icon: what the filter on the top of the page shows and hides
const KINDS: { icon: IconName; label: string }[] = [
  { icon: "js", label: "vanilla" },
  { icon: "react", label: "react" },
];

// What the home page keeps in the address (the queryparams-react skill, ./queryparams/): the open tab, the two
// checkboxes of the filter and "Install globally". A link to the page opens it in the same state, a value equal
// to its default is not in the address at all. Short keys: ?t=install&v=0&g=1
const TABS = ["demos", "install", "pwa"] as const;

const flag = (fallback: boolean) => ({
  default: fallback,
  encode: (value: boolean) => (value ? "1" : "0"),
  decode: (value: string) => (value === "1" ? true : value === "0" ? false : fallback),
});

const { useQueryParams } = createUseQueryParams({
  // the back button of the browser returns to the previous tab
  tab: {
    default: "demos" as (typeof TABS)[number],
    key: "t",
    history: "push",
    encode: (value) => value,
    decode: (value) => (TABS.includes(value as (typeof TABS)[number]) ? (value as (typeof TABS)[number]) : "demos"),
  },
  vanilla: { ...flag(true), key: "v" },
  react: { ...flag(true), key: "r" },
  global: { ...flag(false), key: "g" },
});

// the home page: the filter and two tabs. missing: the slug of a demo which doesn't exist
function List(props: { home: string; missing?: string }) {
  const { home, missing: slug } = props;
  const { params, setParam, setParams } = useQueryParams();
  // which kinds are listed, in both tabs: demos in the first, skills in the second
  const shown: Shown = { js: params.vanilla, react: params.react };

  // Hiding both would leave empty tabs: unticking the only one ticked ticks the other one instead
  const toggle = (icon: IconName) => {
    const next = { ...shown, [icon]: !shown[icon] };
    if (!next.react && !next.js) setParams({ vanilla: icon !== "js", react: icon !== "react" });
    else setParams({ vanilla: next.js, react: next.react });
  };

  return (
    <main className="demos">
      <h1>DbDiagram</h1>
      <p className="demos-lead">Demos of the component drawing a relational database from JSON.</p>
      {/* the markup of the gcp-css skill, a checkbox without a row: the input inside of its label */}
      <div className="demos-filter gcp-css">
        {KINDS.map((kind) => (
          <label key={kind.icon}>
            <input
              type="checkbox"
              id={`demos-show-${kind.icon}`}
              data-testid={`demos-show-${kind.icon}`}
              checked={shown[kind.icon]}
              onChange={() => toggle(kind.icon)}
            />
            <Icon icon={kind.icon} />
            {kind.label}
          </label>
        ))}
      </div>
      {/* the tabs of the vanilla-tabs skill (./tabs/): the demos, and how to install the skills */}
      <Tabs
        className="demos-tabs"
        index={TABS.indexOf(params.tab)}
        onChange={(index) => setParam("tab", TABS[index] ?? null)}
      >
        <Tab label="Demos">
          <DemoList home={home} missing={slug} shown={shown} />
        </Tab>
        <Tab label="Install the skill">
          <Install shown={shown} global={params.global} onGlobal={(value) => setParam("global", value)} />
        </Tab>
        {/* the app in pwa/: not a demo and not filtered by the checkboxes above */}
        <Tab
          label={
            <>
              <PwaIcon />
              The app (PWA)
            </>
          }
        >
          <Pwa home={home} />
        </Tab>
      </Tabs>
    </main>
  );
}

// the first tab of the home page: the groups of links, of the kinds ticked in the filter
function DemoList(props: { home: string; missing?: string; shown: Shown }) {
  const { home, missing: slug, shown } = props;

  return (
    <>
      {slug && <p className="demos-missing">There is no demo "{slug}".</p>}
      {GROUPS.map((group) => (
        <section key={group.title}>
          <h2>{group.title}</h2>
          <p className="demos-group-lead">{group.lead}</p>
          <ul>
            {group.demos
              .filter((d) => shown[d.icon])
              .map((d) => (
                <li key={d.slug}>
                  <Icon icon={d.icon} />
                  <a href={`${home}${d.slug}/`}>{d.title}</a>
                  {/* the tags go under the link, on a line of their own */}
                  {d.tags && <br />}
                  <Tags tags={d.tags} />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </>
  );
}
