/**
 * Demo "css-react-module", one of the css demos (../frame.tsx, "The css demos" in CONTEXT.md): a separate css FILE (../theme.css) imported as a CSS module script: the browser gives a ready CSSStyleSheet.
 */

import { HowToCss, ReactCssDemo } from "../frame.tsx";
import { useEffect, useState } from "react";
import DbDiagram from "../../../dbdiagram/DbDiagram.tsx";
import install from "../howto/react-install.sh?raw";
import type { DiagramDocuments } from "../frame.tsx";
// the address of the file
import url from "../theme.css?url";
import themeCss from "../theme.css?raw";
import app from "../howto/react-module.tsx?raw";

// The technique: import ... with { type: "css" }. A module is loaded once for the page, every import of the same
// address gets the same CSSStyleSheet. The import is dynamic and its address is a variable, so the bundler
// leaves it to the browser
const loadTheme = async () => {
  // a full address (http://...): the dev server of Vite rewrites relative ones into requests for JavaScript
  const address = new URL(url, location.href).href;
  const module: { default: CSSStyleSheet } = await import(/* @vite-ignore */ address, { with: { type: "css" } });
  return module.default;
};

function Diagram(props: DiagramDocuments) {
  // undefined until the file arrives, and for good in a browser without CSS module scripts
  const [css, setCss] = useState<CSSStyleSheet>();

  useEffect(() => {
    loadTheme().then(setCss, () => {});
  }, []);

  return <DbDiagram {...props} css={css} />;
}

const howto = (
  <HowToCss
    scope="all"
    group="sheet-react"
    lead={
      <>
        The css in a file of its own, loaded by the browser itself: a CSS module script. The import gives a ready{" "}
        <code>CSSStyleSheet</code>, and because a module is loaded once for the page it is shared by nature.{" "}
        <strong>Not every browser supports it</strong>: where it doesn't, the diagram keeps its own look. In a React
        project the bundled import (the demo with <code>?inline</code>) is the safer choice.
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
            Create <code>public/theme.css</code>: files of <code>public/</code> are served as they are, the bundler
            doesn't touch them.
          </>
        ),
        files: [{ file: "public/theme.css", lang: "css", value: themeCss }],
      },
      {
        title: "Import it and render",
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

export default function DemoCssReactModule() {
  return (
    <ReactCssDemo
      scope="all"
      title={
        <>
          A css file imported as a module:{" "}
          <code>
            import(url, {"{"} with: {"{"} type: "css" {"}"} {"}"})
          </code>
          .
        </>
      }
      howto={howto}
    >
      {(documents) => <Diagram {...documents} />}
    </ReactCssDemo>
  );
}
