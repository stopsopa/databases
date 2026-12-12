/**
 * The "How to build it" tab of the demo "colors" (./DemoColors.tsx): the same diagram from scratch, in a new
 * Vite + TypeScript project. The code is in ./howto/, see "How to" in CONTEXT.md.
 */

import { Code } from "../page/Code.tsx";
import { HowTo, Step } from "../page/HowTo.tsx";
import page from "./howto/index.html?raw";
import install from "./howto/install.sh?raw";
import main from "./howto/main.ts?raw";

export default function HowToColors() {
  return (
    <HowTo
      lead={
        <>
          This example <strong>extends</strong> the web component <code>&lt;db-diagram&gt;</code> (the element as it is:
          the demo <a href="../wc/">The web component as it is</a>) with a type of our own: every column can carry{" "}
          <code>data: {"{ color }"}</code> in the metadata document (<code>meta.json</code>, the one with the notes),
          and a custom row lets the user pick it. The schema is not touched. Built with TypeScript, because the point of
          this demo is the typed metadata; there is no framework.
        </>
      }
    >
      <Step title="Create the project and get the web component">
        <p>
          The component is not an npm package: it is one directory, <code>src/wc/</code>, made to be copied into a
          project. It needs a bundler which compiles TypeScript and gives the text of a css file for an import ending
          with <code>?inline</code>. Vite does both.
        </p>
        <Code lang="sh" value={install} />
      </Step>
      <Step title="The page">
        <p>
          Replace <code>index.html</code> of the template. The element fills its parent, so the parent needs a height.
        </p>
        <Code file="index.html" lang="html" value={page} />
      </Step>
      <Step title="The type, the row and the element">
        <p>
          Replace <code>src/main.ts</code> of the template (its other files in <code>src/</code> can be deleted). Three
          things happen here: <code>ColorTypes</code> says what <code>data</code> of a column is in the metadata,{" "}
          <code>colorRow</code> draws the default row plus the picker and writes the color with{" "}
          <code>props.onData()</code>, and the element gets both together with the documents.
        </p>
        <Code file="src/main.ts" lang="typescript" value={main} />
      </Step>
      <Step title="Without TypeScript">
        <p>
          The same works with no build step: drop the types and import from{" "}
          <code>https://stopsopa.github.io/databases/cdn/db-diagram.js</code> in a{" "}
          <code>&lt;script type="module"&gt;</code>, the way the demo{" "}
          <a href="../wc-custom/">The web component extended</a> shows in its "How to build it" tab.
        </p>
      </Step>
    </HowTo>
  );
}
