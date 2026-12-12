/**
 * Demo "compact-react" of the React component <DbDiagram /> (src/dbdiagram/), listed in ../Demos.tsx: the prop
 * variant="compact", the diagram in the fashion of the designer of phpMyAdmin. Everything smaller and closer,
 * relations drawn as straight lines. The one of the web component: ./DemoCompactWc.tsx.
 *
 * The component is used as it is: the variant is a part of it, nothing is added (no css, no custom row). The
 * checkbox on the top switches the prop, to compare with the default look on the same documents.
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
import HowToCompactReact from "./HowToCompactReact.tsx";
import "./DemoCompact.css";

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

export default function DemoCompactReact() {
  const [compact, setCompact] = useState(true);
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
    <DemoPage howto={<HowToCompactReact />}>
      <div className="demo-compact">
        <header>
          <label>
            <input type="checkbox" checked={compact} onChange={(e) => setCompact(e.target.checked)} />
            compact
          </label>
          <span>
            <code>{compact ? '<DbDiagram variant="compact" />' : "<DbDiagram />"}</code>: the same documents, smaller
            tables, straight lines. Hover a table or a row for what was taken out of it.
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
              variant={compact ? "compact" : "default"}
            />
          )}
        </Split>
      </div>
    </DemoPage>
  );
}
