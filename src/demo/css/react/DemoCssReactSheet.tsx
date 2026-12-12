/**
 * Demo "css-react-sheet", one of the css demos (../frame.tsx, "The css demos" in CONTEXT.md): ONE CSSStyleSheet, created once and given to the prop `css`.
 */

import { HowToCss, ReactCssDemo } from "../frame.tsx";
import DbDiagram from "../../../dbdiagram/DbDiagram.tsx";
import install from "../howto/react-install.sh?raw";
import app from "../howto/react-sheet.tsx?raw";

// the technique: a stylesheet created once (when this module is loaded), not on every render or for every diagram
const theme = new CSSStyleSheet();
theme.replaceSync(`
  .dbd-table { border-width: 2px; border-color: var(--dbd-text); border-radius: 0; box-shadow: 4px 4px 0 var(--dbd-text); }
  .dbd-header { border-radius: 0; letter-spacing: 0.5px; text-transform: uppercase; }
  .dbd-relation-line { stroke-dasharray: 6 4; }
`);

const howto = (
  <HowToCss
    scope="all"
    group="sheet-react"
    lead={
      <>
        The prop <code>css</code> also takes a <code>CSSStyleSheet</code>. It is parsed once, where it is created, and
        every <code>&lt;DbDiagram /&gt;</code> given the same object shares it: nothing is loaded or parsed for each
        instance. This is what the three demos with a css file build on.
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
        title: "Render it with the stylesheet",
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

export default function DemoCssReactSheet() {
  return (
    <ReactCssDemo
      scope="all"
      title={
        <>
          One <code>CSSStyleSheet</code>, created once:{" "}
          <code>
            &lt;DbDiagram css={"{"}theme{"}"} /&gt;
          </code>
          .
        </>
      }
      howto={howto}
    >
      {(documents) => <DbDiagram {...documents} css={theme} />}
    </ReactCssDemo>
  );
}
