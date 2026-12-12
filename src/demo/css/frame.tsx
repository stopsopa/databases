/**
 * What the css demos share (./wc/*.tsx, ./react/*.tsx): twelve small demos, one per way of getting css into the
 * diagram, each for the web component and for the React component. Everything which is NOT the technique is
 * here, so the file of a demo holds the technique and nothing else:
 *
 *   <WcCssDemo title howto inject={(diagram) => { diagram.css = ...; }} />
 *       renders <db-diagram>, gives it the documents (../files.ts) and calls inject() with the element
 *
 *   <ReactCssDemo title howto>{(documents) => <DbDiagram {...documents} css={...} />}</ReactCssDemo>
 *       loads the documents and gives them, with their callbacks, to the function rendering the diagram
 *
 *   <HowToCss lead steps />
 *       the "How to build it" tab from a list of steps, see "The css demos" in CONTEXT.md
 *
 * Both frames render the two tabs (../page/DemoPage.tsx) and the JSON panel (../split/Split.tsx) every demo
 * page has.
 */

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import "../../wc/index.ts";
import type { DbDiagramElement } from "../../wc/index.ts";
import { loadDocuments, saveDocument } from "../files.ts";
import { Code } from "../page/Code.tsx";
import { DemoPage } from "../page/DemoPage.tsx";
import { HowTo, Step } from "../page/HowTo.tsx";
import { JsonTabs, Split } from "../split/Split.tsx";
import type { Documents } from "../split/Split.tsx";
import "./frame.css";

type DocumentName = "schema" | "positions" | "meta";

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

function Frame(props: {
  title: ReactNode;
  howto: ReactNode;
  status: string;
  documents: Documents;
  children: ReactNode;
}) {
  return (
    <DemoPage howto={props.howto}>
      <div className="demo-css">
        <header>
          <span>{props.title}</span>
          <span className="app-status">{props.status}</span>
        </header>
        <Split panel={<JsonTabs documents={props.documents} />}>{props.children}</Split>
      </div>
    </DemoPage>
  );
}

/**
 * The web component. inject(): the technique of the demo, called once with the element (it can be async:
 * what it throws is shown as the status).
 */
export function WcCssDemo(props: {
  title: ReactNode;
  howto: ReactNode;
  inject: (diagram: DbDiagramElement) => void | Promise<void>;
}) {
  const ref = useRef<DbDiagramElement>(null);
  const [status, setStatus] = useState("loading...");
  const [documents, setDocuments] = useState<Documents>({});
  const inject = useRef(props.inject);

  useEffect(() => {
    const diagram = ref.current!;
    const enqueue = createQueue(setStatus);
    const show = (changed: Documents) => setDocuments((all) => ({ ...all, ...changed }));

    enqueue(async () => {
      const { status, ...data } = await loadDocuments();
      diagram.schemas = data.schema;
      diagram.positions = data.positions;
      diagram.meta = data.meta;
      show(data);
      return status;
    });
    const changed = (name: DocumentName) => (value: unknown) => {
      show({ [name]: value });
      enqueue(() => saveDocument(name, value));
    };
    const off = [
      diagram.on("schemas", changed("schema")),
      diagram.on("positions", changed("positions")),
      diagram.on("meta", changed("meta")),
    ];

    Promise.resolve()
      .then(() => inject.current(diagram))
      .catch((e: unknown) => setStatus(`the css was not injected: ${e instanceof Error ? e.message : String(e)}`));

    return () => off.forEach((unsubscribe) => unsubscribe());
  }, []);

  return (
    <Frame title={props.title} howto={props.howto} status={status} documents={documents}>
      <db-diagram ref={ref} />
    </Frame>
  );
}

// the documents and their callbacks, ready to be spread on <DbDiagram />
export type DiagramDocuments = {
  schemas: unknown;
  positions: unknown;
  meta: unknown;
  onSchemas: (schema: unknown) => void;
  onPositions: (positions: unknown) => void;
  onMeta: (meta: unknown) => void;
};

/**
 * The React component. children(): the technique of the demo, a function rendering <DbDiagram /> with the
 * documents it gets. Called when they are loaded.
 */
export function ReactCssDemo(props: {
  title: ReactNode;
  howto: ReactNode;
  children: (documents: DiagramDocuments) => ReactNode;
}) {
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

  const changed = (name: DocumentName) => (value: unknown) => {
    setDocuments((all) => ({ ...all, [name]: value }));
    enqueue(() => saveDocument(name, value));
  };

  return (
    <Frame title={props.title} howto={props.howto} status={status} documents={documents ?? {}}>
      {documents &&
        props.children({
          schemas: documents.schema,
          positions: documents.positions,
          meta: documents.meta,
          onSchemas: changed("schema"),
          onPositions: changed("positions"),
          onMeta: changed("meta"),
        })}
    </Frame>
  );
}

export type HowToStep = {
  title: string;
  text: ReactNode;
  // the files of the step, shown one under another
  files?: { file?: string; lang: string; value: string }[];
};

export function HowToCss(props: { lead: ReactNode; steps: HowToStep[] }) {
  return (
    <HowTo lead={props.lead}>
      {props.steps.map((step) => (
        <Step key={step.title} title={step.title}>
          <p>{step.text}</p>
          {step.files?.map((file) => (
            <Code key={file.file ?? file.lang} file={file.file} lang={file.lang} value={file.value} />
          ))}
        </Step>
      ))}
    </HowTo>
  );
}
