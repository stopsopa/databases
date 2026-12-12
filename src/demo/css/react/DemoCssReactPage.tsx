/**
 * Demo "css-react-page", one of the css demos (../frame.tsx, "The css demos" in CONTEXT.md): <DbDiagram /> styled from the css of the PAGE (../page.css): --dbd-* variables and ::part(). Nothing is injected.
 */

import { HowToCss, ReactCssDemo } from "../frame.tsx";
import DbDiagram from "../../../dbdiagram/DbDiagram.tsx";
import install from "../howto/react-install.sh?raw";
import "../page.css";
import appCss from "../howto/react-page.css?raw";
import app from "../howto/react-page.tsx?raw";

const howto = (
  <HowToCss
    scope="all"
    group="page-react"
    lead={
      <>
        The simplest way, with nothing injected: the diagram is a shadow root which keeps the css of the page out, with
        two exceptions. Custom properties are inherited through it (the <code>--dbd-*</code> variables of the
        component), and the element exposes parts: <code>::part(table | header | row | toolbar)</code>.{" "}
        <code>className</code> of <code>&lt;DbDiagram /&gt;</code> lands on the element. Anything deeper needs css
        injected: the next demos.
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
        title: "The css of the page",
        text: (
          <>
            Replace <code>src/App.css</code> of the template.
          </>
        ),
        files: [{ file: "src/App.css", lang: "css", value: appCss }],
      },
      {
        title: "Render it with a class",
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

export default function DemoCssReactPage() {
  return (
    <ReactCssDemo
      scope="all"
      title={
        <>
          The css of the page: <code>--dbd-*</code> variables and <code>::part()</code>, found by <code>className</code>
          . Nothing is injected.
        </>
      }
      howto={howto}
    >
      {(documents) => <DbDiagram {...documents} className="themed" />}
    </ReactCssDemo>
  );
}
