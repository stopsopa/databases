/**
 * The "How to build it" tab of the demo "disk" (./DemoDisk.tsx): the React component from scratch, in a new
 * Vite + React project. The code is in ./howto/, see "How to" in CONTEXT.md.
 */

import { Code } from "../page/Code.tsx";
import { HowTo, Step } from "../page/HowTo.tsx";
import appCss from "./howto/App.css?raw";
import app from "./howto/App.tsx?raw";
import install from "./howto/install.sh?raw";
import main from "./howto/main.tsx?raw";
import starRow from "./howto/StarRow.tsx?raw";
import schemaSource from "../../wc/schema.ts?raw";

// The types of the schema document cut out of the real src/wc/schema.ts (from VERSION to the end of DbSchema),
// so what is shown can't get out of date. The rest of that file (positions, notes, validators) is left out.
const FROM = "export const VERSION";
const TO = "export type Point";
const schemaTypes = schemaSource.slice(schemaSource.indexOf(FROM), schemaSource.indexOf(TO));

export default function HowToDisk() {
  return (
    <HowTo
      lead={
        <>
          <code>&lt;DbDiagram /&gt;</code> is the React component: a thin wrapper of the web component{" "}
          <code>&lt;db-diagram&gt;</code>. This is the demo of the first tab from scratch: the diagram, a live JSON
          editor of the schema next to it, and a custom row written as a React component.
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
      <Step title="The structure of the schema (part of the component)">
        <p>
          <strong>Everything in this file belongs to the component.</strong> It came with <code>src/wc/</code>, there is
          nothing to create or to change here: <code>DbSchema</code> in <code>src/wc/schema.ts</code> is the
          specification of the document the diagram draws, with all the types it is made of (<code>Table</code>,{" "}
          <code>Column</code>, <code>Relation</code>, <code>ColumnRef</code>...). Tables have columns, relations join
          columns, all referred to by name.
        </p>
        <p>
          The one place left open for an application is <code>meta</code> of a table and of a column: the type
          parameters <code>TM</code> and <code>CM</code>, <code>unknown</code> until somebody says what they are.{" "}
          <strong>What this example adds of its own is only that</strong>: the type <code>ColumnMeta</code> (a star of a
          column) and <code>DemoTypes</code> built from it, both declared in <code>src/StarRow.tsx</code> in the step
          "The custom row" below.
        </p>
        <Code
          file="src/wc/schema.ts: types of the component, a part of the file"
          lang="typescript"
          value={schemaTypes}
        />
      </Step>
      <Step title="Render it">
        <p>
          Replace <code>src/App.tsx</code> of the template. It imports the type <code>DbSchema</code> shown above for
          its starter schema. The three documents are props (objects, not JSON text), every change made in the diagram
          comes back through <code>onSchemas</code>, <code>onPositions</code> and <code>onNotes</code>.
        </p>
        <Code file="src/App.tsx" lang="tsx" value={app} />
      </Step>
      <Step title="The custom row">
        <p>
          A React component given as <code>renderRow</code>. It wraps <code>&lt;RowView /&gt;</code>, the default row,
          and adds a star which it keeps in the metadata of the column.
        </p>
        <p>
          <strong>The types declared in this file are the extension of this example</strong>, not a part of the
          component: <code>ColumnMeta</code> is what goes to <code>meta</code> of a column (the parameter{" "}
          <code>CM</code> of <code>DbSchema</code> above), <code>DemoTypes</code> gives it to{" "}
          <code>&lt;DbDiagram /&gt;</code>. Everything imported from <code>./wc/</code> and <code>./dbdiagram/</code> is
          the component.
        </p>
        <Code file="src/StarRow.tsx" lang="tsx" value={starRow} />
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
    </HowTo>
  );
}
