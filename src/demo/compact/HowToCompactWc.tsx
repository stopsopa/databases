/**
 * The "How to build it" tab of the demo "compact-wc" (./DemoCompactWc.tsx): the same page from scratch, with
 * no build step. The code is in ./howto/, see "How to" in CONTEXT.md.
 */

import { Code } from "../page/Code.tsx";
import { HowTo, Step } from "../page/HowTo.tsx";
import page from "./howto/index.html?raw";
import script from "./howto/property.js?raw";

export default function HowToCompactWc() {
  return (
    <HowTo
      lead={
        <>
          <code>variant="compact"</code> draws the diagram in the fashion of the designer of phpMyAdmin: everything is
          smaller and closer, to fit more tables in the same room, and relations are straight lines.{" "}
          <strong>It is a part of the component</strong>, one attribute of the tag: no css to write, nothing to add.
          Without it the page is the demo <a href="../wc/">The web component as it is</a>.
        </>
      }
    >
      <Step title="One html file">
        <p>
          Save it as <code>index.html</code> and open it in a browser. The only difference from a page with the default
          look is the attribute <code>variant="compact"</code> of the tag. The checkbox switches it, to compare.
        </p>
        <Code file="index.html" lang="html" value={page} />
      </Step>
      <Step title="The same from JavaScript">
        <p>
          The attribute has a property of the same name. Its values: <code>"default"</code> and <code>"compact"</code>,
          anything else is the default one.
        </p>
        <Code lang="javascript" value={script} />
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
