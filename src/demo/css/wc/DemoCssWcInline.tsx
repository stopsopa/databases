/**
 * Demo "css-wc-inline", one of the css demos (../frame.tsx, "The css demos" in CONTEXT.md): a separate css FILE (../theme.css) bundled as text with "?inline", one CSSStyleSheet made of it.
 */

import { HowToCss, WcCssDemo } from "../frame.tsx";
// the technique: "?inline" gives the text of the file
import text from "../theme.css?inline";
import themeCss from "../theme.css?raw";
import install from "../howto/wc-inline.sh?raw";
import page from "../howto/wc-inline.html?raw";
import main from "../howto/wc-inline.ts?raw";

// one stylesheet for the page, shared by every diagram given it
const theme = new CSSStyleSheet();
theme.replaceSync(text);

const howto = (
  <HowToCss
    scope="all"
    group="sheet-wc"
    lead={
      <>
        The css in a file of its own, for a project with a bundler: the import ending with <code>?inline</code> gives
        the text of the file, one <code>CSSStyleSheet</code> is made of it and shared by every diagram. The css travels
        inside of the JavaScript of the application: no request of its own, nothing to wait for.
      </>
    }
    steps={[
      {
        title: "Create the project and get the web component",
        text: (
          <>
            With a bundler the component is the directory <code>src/wc/</code>, copied into the project.
          </>
        ),
        files: [{ lang: "sh", value: install }],
      },
      {
        title: "The css file",
        text: (
          <>
            Create <code>src/theme.css</code>. Css for the inside of the diagram: the classes are the ones of{" "}
            <code>src/wc/db-diagram.css</code>.
          </>
        ),
        files: [{ file: "src/theme.css", lang: "css", value: themeCss }],
      },
      {
        title: "The page",
        text: (
          <>
            Replace <code>index.html</code> of the template.
          </>
        ),
        files: [{ file: "index.html", lang: "html", value: page }],
      },
      {
        title: "Import the file and inject it",
        text: (
          <>
            Replace <code>src/main.ts</code> of the template (its other files in <code>src/</code> can be deleted).
          </>
        ),
        files: [{ file: "src/main.ts", lang: "typescript", value: main }],
      },
    ]}
  />
);

export default function DemoCssWcInline() {
  return (
    <WcCssDemo
      scope="all"
      title={
        <>
          A css file bundled as text: <code>import text from "./theme.css?inline"</code>.
        </>
      }
      howto={howto}
      inject={(diagram) => {
        diagram.css = theme;
      }}
    />
  );
}
