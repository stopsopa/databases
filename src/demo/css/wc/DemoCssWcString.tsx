/**
 * Demo "css-wc-string", one of the css demos (../frame.tsx, "The css demos" in CONTEXT.md): css as a STRING given to the property `css`.
 */

import { HowToCss, WcCssDemo } from "../frame.tsx";
import page from "../howto/wc-string.html?raw";

// the technique: a string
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
        Css injected into the shadow root of the diagram as a string, through the property <code>css</code>. The
        shortest way to reach anything inside. Every diagram given a string parses it for itself: with many diagrams on
        a page use one <code>CSSStyleSheet</code> instead: the demos above this one on the list. The css is the same in
        all of these demos (a theme: square tables with a hard shadow, uppercase headers, dashed lines), only the way it
        gets in differs.
      </>
    }
    steps={[
      {
        title: "One html file",
        text: (
          <>
            Save it as <code>index.html</code> and open it in a browser: nothing to install, no build step.
          </>
        ),
        files: [{ file: "index.html", lang: "html", value: page }],
      },
    ]}
  />
);

export default function DemoCssWcString() {
  return (
    <WcCssDemo
      scope="each"
      title={
        <>
          A string: <code>diagram.css = "..."</code>.
        </>
      }
      howto={howto}
      inject={(diagram) => {
        diagram.css = CSS;
      }}
    />
  );
}
