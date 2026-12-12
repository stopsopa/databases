/**
 * The "How to build it" tab of the demo "compact-react" (./DemoCompactReact.tsx): the React component with
 * variant="compact" from scratch, in a new Vite + React project. The code is in ./howto/ (what is the same as
 * in the demo "disk" is taken from ../disk/howto/), see "How to" in CONTEXT.md.
 */

import { Code } from "../page/Code.tsx";
import { HowTo, Step } from "../page/HowTo.tsx";
import install from "../disk/howto/install.sh?raw";
import main from "../disk/howto/main.tsx?raw";
import appCss from "./howto/App.css?raw";
import app from "./howto/App.tsx?raw";

export default function HowToCompactReact() {
  return (
    <HowTo
      lead={
        <>
          <code>variant="compact"</code> draws the diagram in the fashion of the designer of phpMyAdmin: everything is
          smaller and closer, to fit more tables in the same room, and relations are straight lines.{" "}
          <strong>It is a part of the component</strong>, one prop of <code>&lt;DbDiagram /&gt;</code>: no css to write,
          nothing to add. Without it the page is the demo <a href="../disk/">The React component as it is</a>.
        </>
      }
    >
      <Step title="Create the project and get the component">
        <p>
          The component is not an npm package: it is two directories made to be copied into a project,{" "}
          <code>src/wc/</code> and <code>src/dbdiagram/</code>, which have to stay next to each other.
        </p>
        <Code lang="sh" value={install} />
      </Step>
      <Step title="Render it">
        <p>
          Replace <code>src/App.tsx</code> of the template. The only difference from a page with the default look is the
          prop <code>variant</code>: <code>"default"</code> or <code>"compact"</code> (the type <code>Variant</code>).
          The checkbox switches it, to compare.
        </p>
        <Code file="src/App.tsx" lang="tsx" value={app} />
      </Step>
      <Step title="The layout">
        <p>
          Replace <code>src/App.css</code>. The only thing the component asks for: its parent has to have a size.
        </p>
        <Code file="src/App.css" lang="css" value={appCss} />
      </Step>
      <Step title="The entry file">
        <p>
          <code>src/main.tsx</code> of the template, without the import of its <code>index.css</code>. Nothing of the
          diagram has to be set up here.
        </p>
        <Code file="src/main.tsx" lang="tsx" value={main} />
      </Step>
      <Step title="What the variant changes">
        <ul>
          <li>
            <strong>Sizes</strong>: lower headers and rows, smaller letters, no minimal width of a table, no shadow and
            no dots on the canvas. A row is its icon, <code>name : type</code> and nothing more, so a table is as wide
            as its longest column.
          </li>
          <li>
            <strong>Lines</strong>: relations are straight lines, also between the points a line is led through by hand.
            A point being dragged snaps to where one of its two lines gets vertical or horizontal, so right angles are
            easy. Hold shift to move it freely. Ctrl / cmd / alt + click (or a double click) removes a point.
          </li>
          <li>
            <strong>The icon of a column</strong> is its primary key button: a key when it is one, click it to switch.
          </li>
          <li>
            <strong>What is not set shows next to the table while it is hovered</strong>: on the right of a row
            "remove", "write a note", "nullable" and "= default", under the table "+ column". A note, nullable or a
            default value which is set stays in the row.
          </li>
          <li>
            <strong>The color of a table</strong> fills its header instead of a stripe above it.
          </li>
          <li>
            <strong>Nothing changes in the documents</strong>: schema, positions and meta are the same in both variants,
            so a diagram can be switched at any time. Tables keep their top left corners, they only get smaller.
            Everything which could be done with the diagram still can.
          </li>
        </ul>
      </Step>
    </HowTo>
  );
}
