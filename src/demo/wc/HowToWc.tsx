/**
 * The "How to build it" tab of the demo "wc" (./DemoWc.tsx): the same page from scratch, with no build step.
 * The code is in ./howto/, see "How to" in CONTEXT.md.
 */

import { Code } from "../page/Code.tsx";
import { HowTo, Step } from "../page/HowTo.tsx";
import bundlerInstall from "./howto/bundler.sh?raw";
import bundlerCode from "./howto/bundler.ts?raw";
import page from "./howto/index.html?raw";
import tagOnly from "./howto/tag-only.html?raw";

export default function HowToWc() {
  return (
    <HowTo
      lead={
        <>
          <code>&lt;db-diagram&gt;</code> is a web component: a custom element with no framework inside. This is the
          demo of the first tab as one html file, with nothing to install and no build step.{" "}
          <strong>The component is used as it is</strong>, nothing is added to it: a row or css of your own is the next
          level, the demo <a href="../wc-custom/">The web component extended</a>.
        </>
      }
    >
      <Step title="One html file">
        <p>
          Save it as <code>index.html</code> and open it in a browser. Everything is in the{" "}
          <code>&lt;script type="module"&gt;</code> at the bottom: the import of <code>db-diagram.js</code> registers
          the element, the three documents go in through properties, changes come out as events.
        </p>
        <Code file="index.html" lang="html" value={page} />
      </Step>
      <Step title="Only the tag: <script src>">
        <p>
          When nothing has to be imported from it, the file can be loaded with a script tag. It has to be{" "}
          <code>type="module"</code>, so it runs after the page was parsed: mind the order when other scripts use the
          element, and write them as modules too.
        </p>
        <Code lang="html" value={tagOnly} />
      </Step>
      <Step title="With a bundler and TypeScript, instead of db-diagram.js">
        <p>
          <code>db-diagram.js</code> is the directory <code>src/wc/</code> of the{" "}
          <a href="https://github.com/stopsopa/databases">repository</a> built into one file. In a project with a
          bundler (Vite) take the directory itself: it is made to be copied, and it comes with the types.
        </p>
        <Code lang="sh" value={bundlerInstall} />
        <Code file="src/main.ts" lang="typescript" value={bundlerCode} />
      </Step>
    </HowTo>
  );
}
