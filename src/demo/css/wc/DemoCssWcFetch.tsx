/**
 * Demo "css-wc-fetch", one of the css demos (../frame.tsx, "The css demos" in CONTEXT.md): a separate css FILE (../theme.css) fetched once, one CSSStyleSheet made of it.
 */

import { HowToCss, WcCssDemo } from "../frame.tsx";
// the address of the file
import url from "../theme.css?url";
import themeCss from "../theme.css?raw";
import page from "../howto/wc-fetch.html?raw";

// The technique: one request and one stylesheet for the page, however many diagrams ask for it.
// The header is here only for the dev server of Vite, which answers a css file with JavaScript unless it is
// asked for text/css. A static server (the build, the page of the "How to build it" tab) doesn't need it
let theme: Promise<CSSStyleSheet> | undefined;

const loadTheme = () =>
  (theme ??= fetch(url, { headers: { Accept: "text/css" } })
    .then((response) => response.text())
    .then((text) => new CSSStyleSheet().replace(text)));

const howto = (
  <HowToCss
    scope="all"
    group="sheet-wc"
    lead={
      <>
        The css in a file of its own, with no build step: the file is fetched once, one <code>CSSStyleSheet</code> is
        made of its text and shared by every diagram. It works in every browser. The styles arrive a moment after the
        diagram is drawn.
      </>
    }
    steps={[
      {
        title: "The css file",
        text: (
          <>
            Save it as <code>theme.css</code>. Css for the inside of the diagram: the classes are the ones of{" "}
            <a href="https://github.com/stopsopa/databases/blob/main/src/wc/db-diagram.css">db-diagram.css</a>.
          </>
        ),
        files: [{ file: "theme.css", lang: "css", value: themeCss }],
      },
      {
        title: "The page",
        text: (
          <>
            Save it as <code>index.html</code> next to the css file and serve the directory over http (
            <code>npx serve</code>): <code>fetch()</code> doesn't read files of a page opened from the disk.
          </>
        ),
        files: [{ file: "index.html", lang: "html", value: page }],
      },
    ]}
  />
);

export default function DemoCssWcFetch() {
  return (
    <WcCssDemo
      scope="all"
      title={
        <>
          A css file fetched once: <code>fetch("./theme.css")</code> + <code>new CSSStyleSheet()</code>.
        </>
      }
      howto={howto}
      inject={async (diagram) => {
        diagram.css = await loadTheme();
      }}
    />
  );
}
