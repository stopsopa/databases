/**
 * The "How to build it" tab of the demo "variant-wc" (./DemoVariantWc.tsx): the same page from scratch, with
 * no build step. The code is in ./howto/, see "How to" in CONTEXT.md.
 */

import { Code } from "../page/Code.tsx";
import { HowTo, Step } from "../page/HowTo.tsx";
import page from "./howto/index.html?raw";
import script from "./howto/property.js?raw";

export default function HowToVariantWc() {
  return (
    <HowTo
      lead={
        <>
          The diagram has two looks, the attribute <code>variant</code> picks one. Without it the diagram is{" "}
          <code>"compact"</code>: in the fashion of the designer of phpMyAdmin, small tables and straight lines, to fit
          many tables in the room there is. <code>variant="comfortable"</code> is the alternative: bigger tables, curved
          lines. <strong>Both are a part of the component</strong>, one attribute of the tag: no css to write, nothing
          to add. Without the attribute the page is the demo <a href="../wc/">The web component as it is</a>.
        </>
      }
    >
      <Step title="One html file">
        <p>
          Save it as <code>index.html</code> and open it in a browser. The only difference from a page with the default
          look is the attribute <code>variant="comfortable"</code> of the tag. The checkbox switches it, to compare.
        </p>
        <Code file="index.html" lang="html" value={page} />
      </Step>
      <Step title="The same from JavaScript">
        <p>
          The attribute has a property of the same name. Its values: <code>"compact"</code> (the default one) and{" "}
          <code>"comfortable"</code>, anything else is the default one.
        </p>
        <Code lang="javascript" value={script} />
      </Step>
      <Step title="The two variants">
        <ul>
          <li>
            <strong>compact, the default</strong>: low headers and rows, small letters. A row is its icon,{" "}
            <code>name : type</code> and nothing more, so a table is as wide as its longest column. The icon of a column
            is its primary key button: a key when it is one, click it to switch. What is not set shows next to the table
            while it is hovered: on the right of a row "remove", "write a note", "nullable" and "= default", under the
            table "+ column". The color of a table fills its header.
          </li>
          <li>
            <strong>compact: straight lines</strong>, also between the points a line is led through by hand. A point
            being dragged snaps to where one of its two lines gets vertical or horizontal, so right angles are easy,
            hold shift to move it freely. When a table is moved, lines which are vertical or horizontal stay that way:
            the points follow the table and the other lines get longer or shorter.
          </li>
          <li>
            <strong>comfortable, the alternative</strong>: taller headers and rows, bigger letters, a minimal width of a
            table, a shadow. All controls are inside of the table: the buttons "PK" and "N" and the place of the default
            value in every row, "+ column" in a footer. The color of a table is a stripe above its header.
          </li>
          <li>
            <strong>comfortable: curved lines</strong>, bent smoothly through the points a line is led through. Nothing
            snaps, and the points of a line stretch with a moved table.
          </li>
          <li>
            <strong>Nothing changes in the documents</strong>: schema, positions and meta are the same in both variants,
            so a diagram can be switched at any time. Tables keep their top left corners, they only change their size.
            Everything which can be done with the diagram can be done in both. In both ctrl / cmd / alt + click (or a
            double click) removes a point of a line.
          </li>
        </ul>
      </Step>
    </HowTo>
  );
}
