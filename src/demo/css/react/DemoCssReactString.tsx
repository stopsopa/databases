/**
 * Demo "css-react-string", one of the css demos (../frame.tsx, "The css demos" in CONTEXT.md): css as a STRING given to the prop `css`.
 */

import { HowToCss, ReactCssDemo } from "../frame.tsx";
import DbDiagram from "../../../dbdiagram/DbDiagram.tsx";
import install from "../howto/react-install.sh?raw";
import app from "../howto/react-string.tsx?raw";

// the technique: a string, defined outside of the component so it is the same one on every render
const CSS = `
  .dbd-table { border-width: 2px; border-color: var(--dbd-text); border-radius: 0; box-shadow: 4px 4px 0 var(--dbd-text); }
  .dbd-header { border-radius: 0; letter-spacing: 0.5px; text-transform: uppercase; }
  .dbd-relation-line { stroke-dasharray: 6 4; }
`;

const howto = (
  <HowToCss
    scope="each"
    lead={
      <>
        Css injected into the shadow root of the diagram as a string, through the prop <code>css</code>. The shortest
        way to reach anything inside. Every diagram given a string parses it for itself: with many diagrams on a page
        use one <code>CSSStyleSheet</code> instead: the demos above this one on the list. The css is the same in all of
        these demos (a theme: square tables with a hard shadow, uppercase headers, dashed lines), only the way it gets
        in differs.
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
        title: "Render it with the css",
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

export default function DemoCssReactString() {
  return (
    <ReactCssDemo
      scope="each"
      title={
        <>
          A string: <code>&lt;DbDiagram css="..." /&gt;</code>.
        </>
      }
      howto={howto}
    >
      {(documents) => <DbDiagram {...documents} css={CSS} />}
    </ReactCssDemo>
  );
}
