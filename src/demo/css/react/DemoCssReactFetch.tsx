/**
 * Demo "css-react-fetch", one of the css demos (../frame.tsx, "The css demos" in CONTEXT.md): a separate css FILE (../theme.css) fetched once, one CSSStyleSheet made of it.
 */

import { HowToCss, ReactCssDemo } from "../frame.tsx";
import { useEffect, useState } from "react";
import DbDiagram from "../../../dbdiagram/DbDiagram.tsx";
import install from "../howto/react-install.sh?raw";
import type { DiagramDocuments } from "../frame.tsx";
// the address of the file
import url from "../theme.css?url";
import themeCss from "../theme.css?raw";
import app from "../howto/react-fetch.tsx?raw";

// The technique: one request and one stylesheet for the page, however many diagrams ask for it.
// The header is here only for the dev server of Vite, which answers a css file of src/ with JavaScript unless
// it is asked for text/css. A file in public/ (the "How to build it" tab) doesn't need it
let theme: Promise<CSSStyleSheet> | undefined;

const loadTheme = () =>
  (theme ??= fetch(url, { headers: { Accept: "text/css" } })
    .then((response) => response.text())
    .then((text) => new CSSStyleSheet().replace(text)));

function Diagram(props: DiagramDocuments) {
  // undefined until the file arrives: the diagram is drawn with its own styles first
  const [css, setCss] = useState<CSSStyleSheet>();

  useEffect(() => {
    loadTheme().then(setCss);
  }, []);

  return <DbDiagram {...props} css={css} />;
}

const howto = (
  <HowToCss
    scope="all"
    group="sheet-react"
    lead={
      <>
        The css in a file of its own which is not bundled: it is fetched once, one <code>CSSStyleSheet</code> is made of
        its text and shared by every diagram. For css which has to stay a separate file (changed without a build, served
        from elsewhere). The styles arrive a moment after the diagram is drawn.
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
            Create <code>public/theme.css</code>: files of <code>public/</code> are served as they are.
          </>
        ),
        files: [{ file: "public/theme.css", lang: "css", value: themeCss }],
      },
      {
        title: "Fetch it once and render",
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

export default function DemoCssReactFetch() {
  return (
    <ReactCssDemo
      scope="all"
      title={
        <>
          A css file fetched once: <code>fetch()</code> + <code>new CSSStyleSheet()</code>, kept in state.
        </>
      }
      howto={howto}
    >
      {(documents) => <Diagram {...documents} />}
    </ReactCssDemo>
  );
}
