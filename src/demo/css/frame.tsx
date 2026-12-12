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
 *   <HowToCss scope group lead steps />
 *       the "How to build it" tab from a list of steps, see "The css demos" in CONTEXT.md. It starts with the
 *       scope of the technique (once for all instances / separately for each) and, with `group`, ends with
 *       how to limit the technique to a group of diagrams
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

/**
 * The first thing to know about a technique: is the css set up once for all diagrams of the page, or for each
 * diagram separately. Said in the link on the home page (../Demos.tsx), on the top of the demo and on the top
 * of its how-to.
 */
export type Scope = "all" | "each";

const SCOPE: Record<Scope, { label: string; text: string }> = {
  all: {
    label: "Once for all instances",
    text: "the css is loaded and parsed one time, however many diagrams there are on the page.",
  },
  each: {
    label: "Separately for each instance",
    text: "every diagram is given the css itself, and parses it itself.",
  },
};

function ScopeBadge(props: { scope: Scope }) {
  return <strong className={`demo-css-scope demo-css-scope-${props.scope}`}>{SCOPE[props.scope].label}</strong>;
}

/**
 * The last step of the how-to of a "once for all" technique: how to limit it to a group of diagrams, by a class
 * or an attribute of the <db-diagram> tag.
 */
export type Group = "page-wc" | "page-react" | "sheet-wc" | "sheet-react";

const GROUP_PAGE_WC = `/* the css of the page: an ordinary selector decides which diagrams it is for */

/* by a class:  <db-diagram class="themed"></db-diagram> */
db-diagram.themed {
  --dbd-accent: #c2410c;
}

db-diagram.themed::part(table) {
  border-radius: 0;
}

/* by an attribute:  <db-diagram data-theme="orange"></db-diagram> */
db-diagram[data-theme="orange"]::part(header) {
  text-transform: uppercase;
}
`;

const GROUP_PAGE_REACT = `/* the css of the page: an ordinary selector decides which diagrams it is for.
   <DbDiagram className="themed" /> puts the class on the element */

.themed {
  --dbd-accent: #c2410c;
}

.themed::part(table) {
  border-radius: 0;
}

/* a second group:  <DbDiagram className="compact" /> */
.compact::part(header) {
  text-transform: uppercase;
}
`;

const GROUP_SHEET = `/* ONE stylesheet, still given to every diagram. Inside of it ":host" is the <db-diagram> tag the stylesheet
   was given to, so ":host(...)" limits a rule to the diagrams with that class or attribute */

/* by a class */
:host(.themed) .dbd-table {
  border-radius: 0;
  box-shadow: 4px 4px 0 var(--dbd-text);
}

/* by an attribute */
:host([data-theme="dashed"]) .dbd-relation-line {
  stroke-dasharray: 6 4;
}

/* no :host(): every diagram given the stylesheet */
.dbd-header {
  text-transform: uppercase;
}
`;

const GROUP_SHEET_WC = `<!-- all three are given the same stylesheet: diagram.css = theme -->
<db-diagram class="themed"></db-diagram>
<db-diagram data-theme="dashed"></db-diagram>
<db-diagram></db-diagram>
`;

const GROUP_SHEET_REACT = `// all are given the same stylesheet. className lands on the element: the class is what <DbDiagram /> can
// be grouped by (it has no prop for other attributes)
<DbDiagram schemas={a} css={theme} className="themed" />
<DbDiagram schemas={b} css={theme} />
`;

function GroupStep(props: { group: Group }) {
  const { group } = props;
  if (group === "page-wc" || group === "page-react") {
    return (
      <Step title="Only a group of diagrams">
        <p>
          The css of the page reaches every diagram its selectors match, so limiting it to a group is plain css: a class
          {group === "page-wc" && " or an attribute"} of the tag. Nothing changes in JavaScript.
        </p>
        <Code lang="css" value={group === "page-wc" ? GROUP_PAGE_WC : GROUP_PAGE_REACT} />
      </Step>
    );
  }
  return (
    <Step title="Only a group of diagrams">
      <p>
        The stylesheet is made once, but it applies only where it is given: a diagram which is not given it is not
        styled. To keep ONE stylesheet for the page and still style groups differently, give it to all of them and limit
        the rules inside with <code>:host()</code>, by a class
        {group === "sheet-wc" && " or an attribute"} of the tag.
      </p>
      <Code file="theme.css" lang="css" value={GROUP_SHEET} />
      <Code
        lang={group === "sheet-wc" ? "html" : "tsx"}
        value={group === "sheet-wc" ? GROUP_SHEET_WC : GROUP_SHEET_REACT}
      />
    </Step>
  );
}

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
  scope: Scope;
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
          <ScopeBadge scope={props.scope} />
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
  scope: Scope;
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
    <Frame scope={props.scope} title={props.title} howto={props.howto} status={status} documents={documents}>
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
  scope: Scope;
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
    <Frame scope={props.scope} title={props.title} howto={props.howto} status={status} documents={documents ?? {}}>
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

// group: how to limit the technique to a group of diagrams, the last step. Only for scope "all"
export function HowToCss(props: { scope: Scope; group?: Group; lead: ReactNode; steps: HowToStep[] }) {
  const { scope, group } = props;
  return (
    <HowTo
      lead={
        <>
          <ScopeBadge scope={scope} />: {SCOPE[scope].text} {props.lead}
        </>
      }
    >
      {props.steps.map((step) => (
        <Step key={step.title} title={step.title}>
          <p>{step.text}</p>
          {step.files?.map((file) => (
            <Code key={file.file ?? file.lang} file={file.file} lang={file.lang} value={file.value} />
          ))}
        </Step>
      ))}
      {group && <GroupStep group={group} />}
    </HowTo>
  );
}
