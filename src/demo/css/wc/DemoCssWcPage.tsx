/**
 * Demo "css-wc-page", one of the css demos (../frame.tsx, "The css demos" in CONTEXT.md): the diagram styled from the css of the PAGE (./page.css): --dbd-* variables and ::part(). Nothing is injected.
 */

import { HowToCss, WcCssDemo } from "../frame.tsx";
import "../page.css";
import page from "../howto/wc-page.html?raw";

const howto = (
  <HowToCss
    scope="all"
    group="page-wc"
    lead={
      <>
        The simplest way, with nothing injected: the diagram is a shadow root which keeps the css of the page out, with
        two exceptions. Custom properties are inherited through it (the <code>--dbd-*</code> variables of the
        component), and the element exposes parts: <code>::part(table | header | row | toolbar)</code>. Enough for
        colors and for the look of these four things, anything deeper needs css injected: the next demos.
      </>
    }
    steps={[
      {
        title: "One html file",
        text: (
          <>
            Save it as <code>index.html</code> and open it in a browser: nothing to install, no build step. The whole
            technique is in the <code>&lt;style&gt;</code> of the page.
          </>
        ),
        files: [{ file: "index.html", lang: "html", value: page }],
      },
    ]}
  />
);

export default function DemoCssWcPage() {
  return (
    <WcCssDemo
      scope="all"
      title={
        <>
          The css of the page: <code>--dbd-*</code> variables and <code>::part()</code>. Nothing is injected into the
          component.
        </>
      }
      howto={howto}
      inject={(diagram) => {
        // the technique: none in JavaScript. The element only gets the class ../page.css looks for
        diagram.classList.add("themed");
      }}
    />
  );
}
