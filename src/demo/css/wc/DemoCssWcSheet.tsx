/**
 * Demo "css-wc-sheet", one of the css demos (../frame.tsx, "The css demos" in CONTEXT.md): ONE CSSStyleSheet, created once and given to the property `css`.
 */

import { HowToCss, WcCssDemo } from "../frame.tsx";
import page from "../howto/wc-sheet.html?raw";

// the technique: a stylesheet created once (when this module is loaded), not for every diagram
const theme = new CSSStyleSheet();
theme.replaceSync(`
  .dbd-table { border-width: 2px; border-color: var(--dbd-text); border-radius: 0; box-shadow: 4px 4px 0 var(--dbd-text); }
  .dbd-header { border-radius: 0; letter-spacing: 0.5px; text-transform: uppercase; }
  .dbd-relation-line { stroke-dasharray: 6 4; }
`);

const howto = (
  <HowToCss
    scope="all"
    group="sheet-wc"
    lead={
      <>
        The property <code>css</code> also takes a <code>CSSStyleSheet</code>. It is parsed once, where it is created,
        and every diagram given the same object shares it: nothing is loaded or parsed for each instance. This is what
        the three demos with a css file build on.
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

export default function DemoCssWcSheet() {
  return (
    <WcCssDemo
      scope="all"
      title={
        <>
          One <code>CSSStyleSheet</code>, created once: <code>diagram.css = theme</code>.
        </>
      }
      howto={howto}
      inject={(diagram) => {
        diagram.css = theme;
      }}
    />
  );
}
