/**
 * The layout every demo page shares (./Split.css): the diagram in a frame on the left, the JSON documents in tabs
 * on the right, and between them a vertical bar which can be dragged left and right to give either more room.
 *
 *   <Split panel={<JsonTabs documents={documents} />}>
 *     <db-diagram ref={ref} />
 *   </Split>
 *
 *   <Split>          the diagram, in its frame, placed on the left
 *   panel            what goes on the right: <Tabs> of ../tabs/ (the vanilla-tabs skill), which fill the panel,
 *                    the open tab scrolls. Nothing (undefined / null / false): no bar and no panel, the diagram
 *                    takes all the room. The width set with the bar survives hiding and showing.
 *   <JsonTabs>       the usual panel: the three documents, read only, each in its tab
 *
 * A demo with a panel of its own (disk/DemoDisk.tsx: editable documents) gives its own <Tabs> as `panel`.
 * Only demo pages use it, never src/wc/ or src/dbdiagram/.
 */

import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { Tab, Tabs } from "../tabs/Tabs.tsx";
import { pretty } from "./pretty.ts";
import "../tabs/vanilla-tabs.css";
import "./Split.css";

// the width of the panel: what it starts with and how far the bar can be dragged
const PANEL_START = 420;
const PANEL_MIN = 180;
// what has to stay for the diagram
const DIAGRAM_MIN = 240;

export function Split(props: { children: ReactNode; panel?: ReactNode }) {
  const { children, panel } = props;
  const mainRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(PANEL_START);
  const [resizing, setResizing] = useState(false);

  // dragging the bar: left gives the panel more room, right less
  const startResize = (e: ReactPointerEvent) => {
    e.preventDefault();
    const start = width;
    const sx = e.clientX;
    const room = (mainRef.current?.clientWidth ?? 0) - DIAGRAM_MIN;
    setResizing(true);
    const move = (ev: PointerEvent) => {
      setWidth(Math.max(PANEL_MIN, Math.min(Math.max(PANEL_MIN, room), start - (ev.clientX - sx))));
    };
    const up = () => {
      setResizing(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const open = panel !== undefined && panel !== null && panel !== false;

  return (
    <div ref={mainRef} className={`demo-split${resizing ? " resizing" : ""}${open ? "" : " alone"}`}>
      <div className="demo-split-frame">{children}</div>
      {open && (
        <>
          <div
            className="demo-split-bar"
            role="separator"
            aria-orientation="vertical"
            aria-label="Drag to resize the panel with the documents"
            onPointerDown={startResize}
          />
          <aside className="demo-split-panel" style={{ width }}>
            {panel}
          </aside>
        </>
      )}
    </div>
  );
}

// the three documents as they are now. A demo keeps them in its state and merges what an event brought
export type Documents = { schema?: unknown; positions?: unknown; meta?: unknown };

export function JsonTabs(props: { documents: Documents }) {
  const { documents } = props;
  return (
    <Tabs>
      <Tab label="schema.json">
        <pre className="demo-split-json">{pretty(documents.schema)}</pre>
      </Tab>
      <Tab label="positions.json">
        <pre className="demo-split-json">{pretty(documents.positions) || "no file yet: cascade layout"}</pre>
      </Tab>
      <Tab label="meta.json">
        <pre className="demo-split-json">{pretty(documents.meta) || "no file yet: no notes, no data"}</pre>
      </Tab>
    </Tabs>
  );
}
