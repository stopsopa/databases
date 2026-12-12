/**
 * Demo "variant-wc" of the web component <db-diagram> (src/wc/), listed in ../Demos.tsx: the attribute
 * `variant`. The default one is "compact" (the diagram in the fashion of the designer of phpMyAdmin: small
 * tables, straight lines), this page shows the alternative, variant="comfortable": bigger tables with all
 * controls inside, relations drawn as curves. The React one: ./DemoVariantReact.tsx.
 *
 * The component is used as it is: the variants are a part of it, nothing is added (no css, no custom row). The
 * checkbox on the top switches the attribute, to compare the two on the same documents.
 *
 * Like in the demo "wc" the diagram is used with plain DOM (setup() below) and the documents are the files of
 * ../files.ts. The two tabs and the JSON panel every demo has: ../page/DemoPage.tsx, ../split/Split.tsx.
 */

import { useEffect, useRef, useState } from "react";
import "../../wc/index.ts";
import type { DbDiagramElement } from "../../wc/index.ts";
import { loadDocuments, saveDocument } from "../files.ts";
import { DemoPage } from "../page/DemoPage.tsx";
import { JsonTabs, Split } from "../split/Split.tsx";
import type { Documents } from "../split/Split.tsx";
import HowToVariantWc from "./HowToVariantWc.tsx";
import "./DemoVariant.css";

// the documents in through properties, out through events: plain DOM. Returns the function undoing it
function setup(diagram: DbDiagramElement, setStatus: (status: string) => void, show: (documents: Documents) => void) {
  // requests go one after another, so the files end up with what was emitted last
  let queue: Promise<unknown> = Promise.resolve();
  const enqueue = (job: () => Promise<string>) => {
    queue = queue
      .then(job)
      .then((done) => setStatus(`${done} at ${new Date().toLocaleTimeString()}`))
      .catch((e: unknown) => setStatus(e instanceof Error ? e.message : String(e)));
  };

  enqueue(async () => {
    const { status, ...data } = await loadDocuments();
    diagram.schemas = data.schema;
    diagram.positions = data.positions;
    diagram.meta = data.meta;
    show(data);
    return status;
  });

  const changed = (name: "schema" | "positions" | "meta") => (value: unknown) => {
    show({ [name]: value });
    enqueue(() => saveDocument(name, value));
  };
  const off = [
    diagram.on("schemas", changed("schema")),
    diagram.on("positions", changed("positions")),
    diagram.on("meta", changed("meta")),
  ];
  return () => off.forEach((unsubscribe) => unsubscribe());
}

export default function DemoVariantWc() {
  const ref = useRef<DbDiagramElement>(null);
  const [comfortable, setComfortable] = useState(true);
  const [status, setStatus] = useState("loading...");
  const [documents, setDocuments] = useState<Documents>({});

  useEffect(() => setup(ref.current!, setStatus, (changed) => setDocuments((all) => ({ ...all, ...changed }))), []);

  return (
    <DemoPage howto={<HowToVariantWc />}>
      <div className="demo-variant">
        <header>
          <label>
            <input type="checkbox" checked={comfortable} onChange={(e) => setComfortable(e.target.checked)} />
            comfortable
          </label>
          <span>
            <code>{comfortable ? '<db-diagram variant="comfortable">' : "<db-diagram>"}</code>:{" "}
            {comfortable
              ? "the alternative look. Bigger tables with all controls inside, curved lines."
              : "the default look, compact. Small tables, straight lines, hover a table or a row for its controls."}
          </span>
          <span className="app-status">{status}</span>
        </header>
        <Split panel={<JsonTabs documents={documents} />}>
          {/* ---- the whole feature: one attribute of the tag */}
          <db-diagram ref={ref} variant={comfortable ? "comfortable" : undefined} />
        </Split>
      </div>
    </DemoPage>
  );
}
