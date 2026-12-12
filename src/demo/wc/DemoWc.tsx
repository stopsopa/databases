/**
 * Demo "wc" of the web component <db-diagram> (src/wc/), listed in ../Demos.tsx.
 *
 * The page is React only because all demos are, the diagram is not: it is the custom element, created by
 * the browser, and everything this file does with it is plain DOM, the way any page without a framework would
 * (see setup() below): properties to give it the documents, events to collect what changed.
 *
 * The documents are the same files as in the demo "disk" (../files.ts: data/schema.json, data/positions.json,
 * data/notes.json through api.ts), each event is written to its file. On the right they are shown live, each in its tab, behind
 * a bar which can be dragged left and right: the layout all demos share, ../split/Split.tsx.
 *
 * The page has two tabs (../page/DemoPage.tsx): the demo, and how to build it from scratch (./HowToWc.tsx).
 *
 * The element is used as it is, nothing is added to it: no custom row, no css. Extending it is another level,
 * shown by demos of their own (../wc-custom/, ../colors/), see "The demos which exist" in CONTEXT.md.
 */

import { useEffect, useRef, useState } from "react";
import "../../wc/index.ts";
import type { DbDiagramElement } from "../../wc/index.ts";
import { loadDocuments, saveDocument } from "../files.ts";
import { DemoPage } from "../page/DemoPage.tsx";
import { JsonTabs, Split } from "../split/Split.tsx";
import type { Documents } from "../split/Split.tsx";
import HowToWc from "./HowToWc.tsx";
import "./DemoWc.css";

/**
 * Everything what is done with the element, in plain DOM. Returns the function undoing it.
 * show(): the documents which changed, to show them next to the diagram.
 */
function setup(diagram: DbDiagramElement, setStatus: (status: string) => void, show: (documents: Documents) => void) {
  // requests go one after another, so the files end up with what was emitted last
  let queue: Promise<unknown> = Promise.resolve();
  // a job resolves with what it did (../files.ts)
  const enqueue = (job: () => Promise<string>) => {
    queue = queue
      .then(job)
      .then((done) => setStatus(`${done} at ${new Date().toLocaleTimeString()}`))
      .catch((e: unknown) => setStatus(e instanceof Error ? e.message : String(e)));
  };

  // in: properties, objects straight from JSON
  enqueue(async () => {
    const { status, ...data } = await loadDocuments();
    diagram.schemas = data.schema;
    diagram.positions = data.positions;
    diagram.notes = data.notes;
    show(data);
    return status;
  });

  // out: events, objects ready to be dumped to JSON
  const off = [
    diagram.on("schemas", (schema) => {
      show({ schema });
      enqueue(() => saveDocument("schema", schema));
    }),
    diagram.on("positions", (positions) => {
      show({ positions });
      enqueue(() => saveDocument("positions", positions));
    }),
    diagram.on("notes", (notes) => {
      show({ notes });
      enqueue(() => saveDocument("notes", notes));
    }),
  ];
  return () => off.forEach((unsubscribe) => unsubscribe());
}

export default function DemoWc() {
  const ref = useRef<DbDiagramElement>(null);
  const [status, setStatus] = useState("loading...");
  const [documents, setDocuments] = useState<Documents>({});

  useEffect(() => setup(ref.current!, setStatus, (changed) => setDocuments((all) => ({ ...all, ...changed }))), []);

  return (
    <DemoPage howto={<HowToWc />}>
      <div className="demo-wc">
        <header>
          <span>The web component as it is: three documents in, three events out. Nothing is added to it.</span>
          <span className="app-status">{status}</span>
        </header>
        <Split panel={<JsonTabs documents={documents} />}>
          <db-diagram ref={ref} />
        </Split>
      </div>
    </DemoPage>
  );
}
