/**
 * Demo "stars" of <DbDiagram /> (src/dbdiagram/DbDiagram.tsx), listed in ../Demos.tsx in the group of demos
 * which EXTEND the component: what the demo "disk" (../disk/DemoDisk.tsx, the component as it is) does, plus
 * two things of our own.
 *
 *   the type       every column can carry  meta: { starred: true }      (DemoTypes of ./StarRow.tsx)
 *   the row        ./StarRow.tsx, a React component given as renderRow: the default row + a star.
 *                  Its styles go in through the prop `css`, the diagram is a shadow root
 *
 * So in data/schema.json a starred column looks like this, and that is all the diagram itself knows about it:
 * it carries `meta` along, what it means is decided here.
 *
 *   { "name": "email", "type": "varchar(255)", "meta": { "starred": true } }
 *
 * The documents are the same files as in the other demos (../files.ts), each callback is written to its file.
 * On the right they are shown live, each in its tab: the layout all demos share, ../split/Split.tsx.
 *
 * The page has two tabs (../page/DemoPage.tsx): the demo, and how to build it from scratch (./HowToStars.tsx).
 */

import { useEffect, useRef, useState } from "react";
import DbDiagram from "../../dbdiagram/DbDiagram.tsx";
import { loadDocuments, saveDocument } from "../files.ts";
import { DemoPage } from "../page/DemoPage.tsx";
import { JsonTabs, Split } from "../split/Split.tsx";
import type { Documents } from "../split/Split.tsx";
import HowToStars from "./HowToStars.tsx";
import StarRow from "./StarRow.tsx";
import type { DemoTypes } from "./StarRow.tsx";
import "./DemoStars.css";

// The star of StarRow.tsx. It is rendered inside of the diagram, which is a shadow root: the css of this page
// doesn't reach it, the styles go in through the prop `css`
const STAR_CSS = `
  .app-star { padding: 0 2px; border: 0; background: none; color: var(--dbd-line); font-size: 13px; line-height: 1; }
  .app-star.app-on { color: #e0a100; }
`;

export default function DemoStars() {
  // undefined: not loaded yet
  const [documents, setDocuments] = useState<Documents>();
  const [status, setStatus] = useState("loading...");

  // requests go one after another, so the files end up with what was emitted last
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  // a job resolves with what it did (../files.ts)
  const enqueue = (job: () => Promise<string>) => {
    queue.current = queue.current
      .then(job)
      .then((done) => setStatus(`${done} at ${new Date().toLocaleTimeString()}`))
      .catch((e: unknown) => setStatus(e instanceof Error ? e.message : String(e)));
  };

  const enqueueRef = useRef(enqueue);

  useEffect(() => {
    enqueueRef.current(async () => {
      const { status, ...data } = await loadDocuments();
      setDocuments(data);
      return status;
    });
  }, []);

  // what a callback of the diagram brought: shown on the right and written to its file
  const changed = (name: "schema" | "positions" | "notes", value: unknown) => {
    setDocuments((all) => ({ ...all, [name]: value }));
    enqueue(() => saveDocument(name, value));
  };

  return (
    <DemoPage howto={<HowToStars />}>
      <div className="demo-stars">
        <header>
          <span>
            Every row has a star, added by a React component of this demo: it is kept in <code>meta.starred</code> of
            the column.
          </span>
          <span className="app-status">{status}</span>
        </header>

        <Split panel={<JsonTabs documents={documents ?? {}} />}>
          {documents && (
            <DbDiagram<DemoTypes>
              schemas={documents.schema}
              positions={documents.positions}
              notes={documents.notes}
              // schema is typed: schema.tables[0].columns[0].meta?.starred is boolean | undefined
              onSchemas={(schema) => changed("schema", schema)}
              onPositions={(positions) => changed("positions", positions)}
              onNotes={(notes) => changed("notes", notes)}
              // the extension: a row and its css
              renderRow={StarRow}
              css={STAR_CSS}
            />
          )}
        </Split>
      </div>
    </DemoPage>
  );
}
