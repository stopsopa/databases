/**
 * Demo "css-react-inline", one of the css demos (../frame.tsx, "The css demos" in CONTEXT.md): a separate css FILE (../theme.css) bundled as text with "?inline", one CSSStyleSheet made of it.
 */

import { HowToCss, ReactCssDemo } from "../frame.tsx";
import DbDiagram from "../../../dbdiagram/DbDiagram.tsx";
import install from "../howto/react-install.sh?raw";
// the technique: "?inline" gives the text of the file
import text from "../theme.css?inline";
import themeCss from "../theme.css?raw";
import app from "../howto/react-inline.tsx?raw";

// one stylesheet for the page, shared by every diagram given it
const theme = new CSSStyleSheet();
theme.replaceSync(text);

const howto = (
  <HowToCss
    scope="all"
    group="sheet-react"
    lead={
      <>
        The css in a file of its own: the import ending with <code>?inline</code> gives the text of the file, one{" "}
        <code>CSSStyleSheet</code> is made of it and shared by every diagram. The css travels inside of the JavaScript
        of the application: no request of its own, nothing to wait for. The way to pick in a React project.
      </>
    }
    steps={[
      {
        title: "Create the project and get the component",
        text: (
          <>
            The component is two directories copied into the project, <code>src/wc/</code> and{" "}
            <code>src/dbdiagram/</code>, next to each other. In <code>src/main.tsx</code> of the template remove the
            line importing <code>./index.css</code>: it centers the page and gives it a width, the diagram needs all of
            it.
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
        title: "Import the file and render",
        text: (
          <>
            Replace <code>src/App.tsx</code> of the template.
          </>
        ),
        files: [{ file: "src/App.tsx", lang: "tsx", value: app }],
      },
    ]}
  />
);

export default function DemoCssReactInline() {
  return (
    <ReactCssDemo
      scope="all"
      title={
        <>
          A css file bundled as text: <code>import text from "./theme.css?inline"</code>.
        </>
      }
      howto={howto}
    >
      {(documents) => <DbDiagram {...documents} css={theme} />}
    </ReactCssDemo>
  );
}
