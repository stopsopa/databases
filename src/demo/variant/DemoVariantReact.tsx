/**
 * Demo "variant-react" of the React component <DbDiagram /> (src/dbdiagram/), listed in ../Demos.tsx: the prop
 * `variant`. The default one is "compact" (the diagram in the fashion of the designer of phpMyAdmin: small
 * tables, straight lines), this page shows the alternative, variant="comfortable": bigger tables with all
 * controls inside, relations drawn as curves. The one of the web component: ./DemoVariantWc.tsx.
 *
 * The component is used as it is: the variants are a part of it, nothing is added (no css, no custom row). The
 * checkbox on the top switches the prop, to compare the two on the same documents.
 *
 * The documents are the files of ../files.ts. The two tabs and the JSON panel every demo has:
 * ../page/DemoPage.tsx, ../split/Split.tsx.
 */

import { useEffect, useState } from "react";
import DbDiagram from "../../dbdiagram/DbDiagram.tsx";
import { loadDocuments, saveDocument } from "../files.ts";
import { DemoPage } from "../page/DemoPage.tsx";
import { JsonTabs, Split } from "../split/Split.tsx";
import type { Documents } from "../split/Split.tsx";
import HowToVariantReact from "./HowToVariantReact.tsx";
import "./DemoVariant.css";

// requests go one after another, so the files end up with what was emitted last. A job resolves with what
// it did (../files.ts)
function createQueue(setStatus: (status: string) => void) {
  let queue: Promise<unknown> = Promise.resolve();
  return (job: () => Promise<string>) => {
    queue = queue
      .then(job)
      .then((done) => setStatus(`${done} at ${new Date().toLocaleTimeString()}`))
      .catch((e: unknown) => setStatus(e instanceof Error ? e.message : String(e)));
  };
}

export default function DemoVariantReact() {
  const [comfortable, setComfortable] = useState(true);
  const [status, setStatus] = useState("loading...");
  // undefined: not loaded yet
  const [documents, setDocuments] = useState<Documents>();
  // made once: the queue lives as long as the page of the demo
  const [enqueue] = useState(() => createQueue(setStatus));

  useEffect(() => {
    enqueue(async () => {
      const { status, ...data } = await loadDocuments();
      setDocuments(data);
      return status;
    });
  }, [enqueue]);

  const changed = (name: "schema" | "positions" | "meta") => (value: unknown) => {
    setDocuments((all) => ({ ...all, [name]: value }));
    enqueue(() => saveDocument(name, value));
  };

  return (
    <DemoPage howto={<HowToVariantReact />}>
      <div className="demo-variant">
        <header>
          <label>
            <input type="checkbox" checked={comfortable} onChange={(e) => setComfortable(e.target.checked)} />
            comfortable
          </label>
          <span>
            <code>{comfortable ? '<DbDiagram variant="comfortable" />' : "<DbDiagram />"}</code>:{" "}
            {comfortable
              ? "the alternative look. Bigger tables with all controls inside, curved lines."
              : "the default look, compact. Small tables, straight lines, hover a table or a row for its controls."}
          </span>
          <span className="app-status">{status}</span>
        </header>
        <Split panel={<JsonTabs documents={documents ?? {}} />}>
          {documents && (
            <DbDiagram
              schemas={documents.schema}
              positions={documents.positions}
              meta={documents.meta}
              onSchemas={changed("schema")}
              onPositions={changed("positions")}
              onMeta={changed("meta")}
              // ---- the whole feature: one prop
              variant={comfortable ? "comfortable" : "compact"}
            />
          )}
        </Split>
      </div>
    </DemoPage>
  );
}
