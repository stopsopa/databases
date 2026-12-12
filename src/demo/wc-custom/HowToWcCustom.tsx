/**
 * The "How to build it" tab of the demo "wc-custom" (./DemoWcCustom.tsx): the same page from scratch, with no
 * build step. The code is in ./howto/, see "How to" in CONTEXT.md.
 */

import { Code } from "../page/Code.tsx";
import { HowTo, Step } from "../page/HowTo.tsx";
import page from "./howto/index.html?raw";

export default function HowToWcCustom() {
  return (
    <HowTo
      lead={
        <>
          This example <strong>extends</strong> the web component <code>&lt;db-diagram&gt;</code>: a row of our own and
          css of our own. The element used as it is, with nothing added, is the demo{" "}
          <a href="../wc/">The web component as it is</a>: start there.
        </>
      }
    >
      <Step title="One html file">
        <p>
          Save it as <code>index.html</code> and open it in a browser, there is nothing to install. The first half of
          the <code>&lt;script type="module"&gt;</code> is the component as it is: the import of{" "}
          <code>db-diagram.js</code> registers the element, the three documents go in through properties, changes come
          out as events.
        </p>
        <p>
          <strong>The extension of this example is the second half</strong>, two more properties of the element:
        </p>
        <ul>
          <li>
            <code>renderRow</code>: <code>starRow()</code> calls the default row of the component (
            <code>defaultRenderRow</code>) and adds a star to it. The star is kept in <code>meta</code> of the column,
            the place the schema leaves for data of the application: the component carries it, what it means is decided
            here;
          </li>
          <li>
            <code>css</code>: the diagram is a shadow root, so the styles of the star, and a theme changing the look of
            the tables, are injected through this property.
          </li>
        </ul>
        <Code file="index.html" lang="html" value={page} />
      </Step>
      <Step title="With TypeScript">
        <p>
          The same with types (what <code>meta</code> of a column is, typed <code>props</code> of the row): the demo{" "}
          <a href="../colors/">with a color in the metadata</a> does exactly that.
        </p>
      </Step>
    </HowTo>
  );
}
