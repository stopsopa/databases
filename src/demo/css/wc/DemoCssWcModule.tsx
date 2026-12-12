/**
 * Demo "css-wc-module", one of the css demos (../frame.tsx, "The css demos" in CONTEXT.md): a separate css FILE (../theme.css) imported as a CSS module script: the browser gives a ready CSSStyleSheet.
 */

import { HowToCss, WcCssDemo } from "../frame.tsx";
// the address of the file
import url from "../theme.css?url";
import themeCss from "../theme.css?raw";
import page from "../howto/wc-module.html?raw";

// The technique: import ... with { type: "css" }. A module is loaded once for the page, every import of the same
// address gets the same CSSStyleSheet.
// Here the import is dynamic and its address is a variable, so the bundler of this project leaves it to the
// browser. A page with no build step writes the static form: the "How to build it" tab
const loadTheme = async () => {
  // a full address (http://...): the dev server of Vite rewrites relative ones into requests for JavaScript
  const address = new URL(url, location.href).href;
  const module: { default: CSSStyleSheet } = await import(/* @vite-ignore */ address, { with: { type: "css" } });
  return module.default;
};

const howto = (
  <HowToCss
    scope="all"
    group="sheet-wc"
    lead={
      <>
        The css in a file of its own, loaded by the browser itself: a CSS module script. The import gives a ready{" "}
        <code>CSSStyleSheet</code>, and because a module is loaded once for the page it is shared by nature. No build
        step, no code. <strong>Not every browser supports it</strong>: where it doesn't, the status of the first tab
        says that the css was not injected, and the diagram keeps its own look.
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
            <code>npx serve</code>): modules are not loaded from the disk.
          </>
        ),
        files: [{ file: "index.html", lang: "html", value: page }],
      },
    ]}
  />
);

export default function DemoCssWcModule() {
  return (
    <WcCssDemo
      scope="all"
      title={
        <>
          A css file imported as a module:{" "}
          <code>
            import theme from "./theme.css" with {"{"} type: "css" {"}"}
          </code>
          .
        </>
      }
      howto={howto}
      inject={async (diagram) => {
        diagram.css = await loadTheme();
      }}
    />
  );
}
