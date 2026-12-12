/**
 * Demo "wc-custom" of the web component <db-diagram> (src/wc/), listed in ../Demos.tsx in the group of demos
 * which EXTEND the component: what the demo "wc" (../wc/DemoWc.tsx, the element as it is) does, plus a row
 * and css of our own.
 *
 * The page is React only because all demos are, the diagram is not: it is the custom element, created by
 * the browser, and everything this file does with it is plain DOM, the way any page without a framework would
 * (see setup() below).
 *
 * The documents are the same files as in the demo "disk" (../files.ts: data/schema.json, data/positions.json,
 * data/meta.json through api.ts), each event is written to its file. On the right they are shown live, each in its tab, behind
 * a bar which can be dragged left and right: the layout all demos share, ../split/Split.tsx.
 *
 * The page has two tabs (../page/DemoPage.tsx): the demo, and how to build it from scratch (./HowToWcCustom.tsx).
 *
 * The two checkboxes are the extensions, both on from the start:
 *   "Custom rows"  a function injected as renderRow: the default row + a star kept in `extra` of the column (schema.json)
 *   "Custom css"   css injected into the shadow root through the property `css`
 */

import { useEffect, useRef, useState } from "react";
import { defaultRenderRow, h, rowExtra } from "../../wc/index.ts";
import type { DbDiagramElement, DbMeta, DbPositions, DbSchema, RowRenderer } from "../../wc/index.ts";
import { loadDocuments, saveDocument } from "../files.ts";
import { DemoPage } from "../page/DemoPage.tsx";
import { JsonTabs, Split } from "../split/Split.tsx";
import type { Documents } from "../split/Split.tsx";
import HowToWcCustom from "./HowToWcCustom.tsx";
import "./DemoWcCustom.css";

// the type parameter of the element: `extra` of a column is the star
type DemoTypes = {
  schema: DbSchema<undefined, { starred?: boolean }>;
  positions: DbPositions;
  meta: DbMeta;
};

// The default row + a star. Called on every change with the same element: the star is created once
const starRow: RowRenderer<DemoTypes> = (props, row) => {
  defaultRenderRow(props, row);
  const extra = rowExtra(row);
  if (!extra) return;
  const starred = props.extra?.starred === true;
  const star = extra.querySelector("button") ?? extra.appendChild(h("button", { type: "button", class: "star" }, "★"));
  star.classList.toggle("on", starred);
  star.setAttribute("aria-label", starred ? "Remove the star" : "Star the column");
  // no star: no `extra` at all, instead of { starred: false } in every column
  star.onclick = () => props.onExtra(starred ? undefined : { ...props.extra, starred: true });
};

// injected into the shadow root: the classes are the ones of src/wc/db-diagram.css
const CUSTOM_CSS = `
  .star { padding: 0 2px; border: 0; background: none; color: var(--dbd-line); font-size: 13px; line-height: 1; }
  .star.on { color: #e0a100; }
`;

const THEME_CSS = `
  .dbd-table { border-radius: 0; border-width: 2px; border-color: var(--dbd-text); box-shadow: 4px 4px 0 var(--dbd-text); }
  .dbd-header { border-radius: 0; text-transform: uppercase; letter-spacing: 0.5px; }
  .dbd-relation-line { stroke-dasharray: 6 4; }
`;

/**
 * Everything what is done with the element, in plain DOM. Returns the function undoing it.
 * show(): the documents which changed, to show them next to the diagram.
 */
function setup(
  diagram: DbDiagramElement<DemoTypes>,
  setStatus: (status: string) => void,
  show: (documents: Documents) => void,
) {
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
    diagram.meta = data.meta;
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
    diagram.on("meta", (meta) => {
      show({ meta });
      enqueue(() => saveDocument("meta", meta));
    }),
  ];
  return () => off.forEach((unsubscribe) => unsubscribe());
}

export default function DemoWcCustom() {
  const ref = useRef<DbDiagramElement>(null);
  // the tag in JSX is the element with the base types, here it is used with the types of this demo
  const element = () => ref.current as unknown as DbDiagramElement<DemoTypes>;
  const [status, setStatus] = useState("loading...");
  const [stars, setStars] = useState(true);
  const [theme, setTheme] = useState(true);
  const [documents, setDocuments] = useState<Documents>({});

  useEffect(() => setup(element(), setStatus, (changed) => setDocuments((all) => ({ ...all, ...changed }))), []);

  useEffect(() => {
    const diagram = element();
    diagram.renderRow = stars ? starRow : undefined;
    diagram.css = theme ? [CUSTOM_CSS, THEME_CSS] : CUSTOM_CSS;
  }, [stars, theme]);

  return (
    <DemoPage howto={<HowToWcCustom />}>
      <div className="demo-wc">
        <header>
          <label>
            <input
              type="checkbox"
              className="check-stars"
              checked={stars}
              onChange={(e) => setStars(e.target.checked)}
            />
            Custom rows (renderRow + extra of a column)
          </label>
          <label>
            <input
              type="checkbox"
              className="check-theme"
              checked={theme}
              onChange={(e) => setTheme(e.target.checked)}
            />
            Custom css (injected into the shadow root)
          </label>
          <span className="app-status">{status}</span>
        </header>
        <Split panel={<JsonTabs documents={documents} />}>
          <db-diagram ref={ref} />
        </Split>
      </div>
    </DemoPage>
  );
}
