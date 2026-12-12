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
      <Step title="Render it">
        <p>
          Replace <code>src/App.tsx</code> of the template. The three documents are props (objects, not JSON text),
          every change made in the diagram comes back through <code>onSchemas</code>, <code>onPositions</code> and{" "}
          <code>onNotes</code>.
        </p>
        <Code file="src/App.tsx" lang="tsx" value={app} />
      </Step>
      <Step title="The custom row">
        <p>
          A React component given as <code>renderRow</code>. It wraps <code>&lt;RowView /&gt;</code>, the default row,
          and adds a star which it keeps in the metadata of the column.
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
