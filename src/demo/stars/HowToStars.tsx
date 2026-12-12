/**
 * The "How to build it" tab of the demo "stars" (./DemoStars.tsx): the React component extended with a row and
 * data of our own in the schema, from scratch, in a new Vite + React project. The code is in ./howto/, see "How to" in
 * CONTEXT.md.
 */

import { Code } from "../page/Code.tsx";
import { HowTo, Step } from "../page/HowTo.tsx";
import appCss from "./howto/App.css?raw";
import app from "./howto/App.tsx?raw";
import install from "./howto/install.sh?raw";
import main from "./howto/main.tsx?raw";
import starRow from "./howto/StarRow.tsx?raw";

export default function HowToStars() {
  return (
    <HowTo
      lead={
        <>
          This example <strong>extends</strong> the React component <code>&lt;DbDiagram /&gt;</code>: every column can
          carry data of our own (<code>extra: {"{ starred }"}</code>) and a row written as a React component shows and
          changes it. The component used as it is, with nothing added, is the demo{" "}
          <a href="../disk/">The React component as it is</a>: start there, it also shows the structure of the schema.
        </>
      }
    >
      <Step title="Create the project and get the component">
        <p>
          The same as without extending. The component is not an npm package: it is two directories made to be copied
          into a project, <code>src/wc/</code> and <code>src/dbdiagram/</code>, which have to stay next to each other.
        </p>
        <Code lang="sh" value={install} />
      </Step>
      <Step title="The extension: a type and a row">
        <p>
          <strong>Everything declared in this file is the extension of this example</strong>, not a part of the
          component; everything it imports from <code>./wc/</code> and <code>./dbdiagram/</code> is the component.
        </p>
        <ul>
          <li>
            <code>ColumnExtra</code>: what this application keeps in <code>extra</code> of a column, the place the
            schema leaves open (the parameter <code>CE</code> of <code>DbSchema&lt;TE, CE&gt;</code>);
          </li>
          <li>
            <code>DemoTypes</code>: gives that type to <code>&lt;DbDiagram /&gt;</code>, from it the props of the row
            and the callbacks are typed;
          </li>
          <li>
            <code>StarRow</code>: a React component given as <code>renderRow</code>. It wraps{" "}
            <code>&lt;RowView /&gt;</code>, the default row of the component, and adds a star.
          </li>
        </ul>
        <Code file="src/StarRow.tsx" lang="tsx" value={starRow} />
      </Step>
      <Step title="Render it">
        <p>
          Replace <code>src/App.tsx</code> of the template. It is the page of the demo without extending, with three
          additions: the type parameter <code>&lt;DbDiagram&lt;DemoTypes&gt;&gt;</code>, and the props{" "}
          <code>renderRow</code> and <code>css</code> (the diagram is a shadow root, the styles of the star have to be
          injected).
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
