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
import schemaSource from "../../wc/schema.ts?raw";

// The types of the schema document cut out of the real src/wc/schema.ts (from VERSION to the end of DbSchema),
// so what is shown can't get out of date. The rest of that file (positions, metadata, validators) is left out.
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
          editor of the schema next to it. <strong>The component is used as it is</strong>, nothing is added to it: a
          row of your own and data of your own in the schema are the next level, the demo{" "}
          <a href="../stars/">The React component extended</a>.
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
          The one place left open for an application is <code>extra</code> of a table and of a column (the type
          parameters <code>TE</code> and <code>CE</code>). This example doesn't use it: it adds no types of its own.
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
          comes back through <code>onSchemas</code>, <code>onPositions</code> and <code>onMeta</code>.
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
    </HowTo>
  );
}
