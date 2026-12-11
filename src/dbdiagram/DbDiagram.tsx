/**
 * <DbDiagram /> - diagram of a relational database (tables + relations between columns) on an infinite canvas,
 * in the fashion of the designer of phpMyAdmin. Fully driven by three JSON documents (spec: ./schema.ts):
 *
 *   <DbDiagram
 *     schemas={schema}                     // DbSchema: tables, columns, relations (required)
 *     positions={positions}                // DbPositions: top left corner of each table (optional)
 *     onSchemas={(next) => ...}       // new DbSchema after every change of the structure made in the UI
 *     notes={notes}                        // DbNotes: a note of each table and column (optional)
 *     onNotes={(next) => ...}        // all notes, after a note was written, changed or removed
 *     noteMaxWidth={320}                   // the biggest size of the tooltip showing a note (optional)
 *     noteMaxHeight={240}
 *   />
 *
 * The three props take objects, never JSON text: what JSON.parse() returned (a string is refused like any other
 * invalid value). The component validates them itself and renders the list of problems instead of the diagram
 * when they are not valid. The three events give objects too (DbSchema, DbPositions, DbNotes), ready for
 * JSON.stringify().
 *
 * How the data flows:
 *   - schemas (the schema) is controlled: the component never keeps its own copy, a change in the UI is only emitted through
 *     onSchemas and becomes visible when the parent passes it back. What is emitted is always valid,
 *     a change which would break the schema (duplicated name...) is refused with a message.
 *   - positions: controlled when given. When the prop is undefined the component remembers the positions
 *     itself, starting from the cascade layout (see ./layout.ts). Tables missing in the given positions
 *     are laid out in a cascade too.
 *   - onPositions fires when a table was dropped after dragging, when the line of a relation was led
 *     differently (its points are a part of the positions, `bezier` of a table), and also when a table was added,
 *     renamed or removed (the list of tables changed, so the list of positions did too).
 *
 *   - notes: like positions, controlled when given, otherwise the component remembers them itself. A note is
 *     { type, note }, one for a table and one for each column (./notes.ts). They follow renames and are dropped with
 *     what they describe, onNotes fires then too.
 *
 * History: every operation made in the UI can be undone and redone: the buttons in the corner, ctrl/cmd + Z,
 * ctrl/cmd + shift + Z (or ctrl + Y). The component keeps the history itself (the last HISTORY_LIMIT operations,
 * until it is unmounted) and undoing is nothing special for the parent: the previous documents are emitted through
 * the same onSchemas / onPositions / onNotes. The shortcuts work when the component was the last thing clicked
 * and the keyboard is not in a text field.
 *
 * Files: the "Save" and "Load" buttons in the corner (dropdown menus of the popover-react-dropdown-menu skill)
 * download the three documents and load them back, in the browser, with no server: as separate JSON files,
 * as one zip archive or as one combined JSON { schema, positions, notes } (./io.ts). What is saved is named by
 * the prop generateName (a function, called on every save): the file when it is one, the directory when there
 * are several. Loading validates what was
 * picked, refuses all of it when anything is wrong, and otherwise is one operation like any other: emitted through
 * the same events and undoable.
 *
 * View: on mount the canvas is aligned so the top left corner of the rectangle containing all tables lands in the
 * top left corner of the component (viewPadding pixels away from the edges). Later changes of props don't move
 * the view: to load a different diagram give the component a new `key`.
 *
 * In the UI: drag a header to move a table, drag the background (or scroll) to move the canvas, ctrl/cmd + scroll
 * to zoom, double click a name, a type or a default value (the "=" of a column) to edit it, drag the dot on the right of a column onto another column to
 * create a relation (from: the column with the foreign key, to: the referenced one), click a line to select it and
 * press Delete to remove it, drag the grip on the left of a column up or down to change the order of columns,
 * click the pencil of a table or of a column to write its note (in a modal dialog, ./NoteDialog.tsx), click the dot in a header to pick the color of a table (from the colors other tables
 * use, or any other).
 *
 * Leading a line: drag the line anywhere to add a point it has to go through, drag a point to move it,
 * ctrl / cmd / alt + click (or double click) a point to remove it, the round arrow on a selected line removes all
 * of them. Points follow the tables: when a table is moved, the points nearer to it move more.
 *
 * Hints are tooltips of the popover-react-tooltip skill (./popover/), never the title attribute: texts used
 * in many places are rendered once (<Tips />) and shared by id, see TIPS.
 *
 * The component fills its parent, which has to have a size.
 *
 * Taking it to another project: copy this whole directory (src/dbdiagram/), everything the component needs is in
 * it, including the files of the skills it is built with (./popover/, ./textarea/). Outside of it only two npm
 * packages are needed: react (19) and interestfor (`pnpm add interestfor`). Then import DbDiagram from
 * "./dbdiagram/DbDiagram.tsx", nothing to set up in the entry file. The project has to compile TypeScript with
 * `allowImportingTsExtensions` (imports here carry the .ts / .tsx extension) and to bundle imported css (Vite does).
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import type React from "react";
import { addColumn, addRelation, addTable, removeColumn, removeRelation, removeTable } from "./edit.ts";
import { formatDefault, moveColumn, parseDefault, renameTable, setTableColor, tableColors } from "./edit.ts";
import { updateColumn } from "./edit.ts";
import NoteDialog from "./NoteDialog.tsx";
import NoteView from "./NoteView.tsx";
import { EMPTY_NOTES, getNote, pruneNotes, renameColumnNotes, renameTableNotes, setNote } from "./notes.ts";
import { columnY, endMark, resolvePositions, sides, toPositions, topLeft } from "./layout.ts";
import { findRoute, mapRouteRefs, readRoutes, setRoute, shiftRoutes } from "./layout.ts";
import { nearestSegment, routeSegments, segmentsMiddle, segmentsPath } from "./layout.ts";
import { defaultGenerateName, filesWarning, readFiles, saveDocuments } from "./io.ts";
import type { Format } from "./io.ts";
import { BORDER, FALLBACK_W, FOOTER_H, HEADER_H, ROW_H, STUB } from "./layout.ts";
import type { Anchor, PositionMap, Route, Segment } from "./layout.ts";
import { formatIssue, validateNotes, validatePositions, validateSchema } from "./schema.ts";
import type { Column, ColumnRef, DbNotes, DbPositions, DbSchema, Issue, Note, Point, Relation } from "./schema.ts";
import type { Table, TableNotes } from "./schema.ts";
// tooltips (the popover-react-tooltip skill): placement, the polyfill of interestfor, hover on any element.
// Imported here, not in the entry file of the application, so the component stays self contained
import "./popover/popover.css";
import "interestfor";
import "./popover/popover.js";
import "./DbDiagram.css";

export type DbDiagramProps = {
  // the structure: an object (parsed JSON, not the text of it), see DbSchema in ./schema.ts
  schemas: unknown;
  // the positions: an object (parsed JSON), see DbPositions in ./schema.ts. undefined: cascade layout
  positions?: unknown;
  onSchemas?: (schema: DbSchema) => void;
  onPositions?: (positions: DbPositions) => void;
  // the notes: an object (parsed JSON), see DbNotes in ./schema.ts. undefined: no notes
  notes?: unknown;
  onNotes?: (notes: DbNotes) => void;
  // default: 320 and 240. The biggest size of the tooltip showing a note (the pencil of a table / column): a number
  // is pixels, a string any css length ("30vw", "20em"). A longer note is scrolled inside of the tooltip
  noteMaxWidth?: number | string;
  noteMaxHeight?: number | string;
  // Called on every "Save", returns the name of what is saved: of the file when it is one (<name>.zip,
  // <name>.json), of the directory when there are several (<name>/schema.json...).
  // default: defaultGenerateName of ./io.ts, the time of saving + "_default_project_name"
  generateName?: () => string;
  // default: 24. Distance in pixels between the top left corner of the tables and of the component after mount
  viewPadding?: number;
  className?: string;
};

type View = { x: number; y: number; zoom: number };

const ZOOM_MIN = 0.2;
const ZOOM_MAX = 2;
// how many operations can be undone
const HISTORY_LIMIT = 200;

// all documents as they were at some moment
type Snapshot = { schema: DbSchema; positions: DbPositions; notes: DbNotes };

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const GRID = 24;
// a table starts to move only after the pointer moved that far, so a click or a double click doesn't emit anything
const DRAG_THRESHOLD = 3;

const SIZES = {
  "--dbd-border": `${BORDER}px`,
  "--dbd-header-h": `${HEADER_H}px`,
  "--dbd-row-h": `${ROW_H}px`,
  "--dbd-footer-h": `${FOOTER_H}px`,
} as CSSProperties;

/**
 * Texts of the tooltips which are the same wherever they are shown: each is rendered once by <Tips /> and many
 * elements point to it with its id (prefix of the instance of the component + the key).
 */
const TIPS = {
  undo: "Undo (ctrl / cmd + Z)",
  redo: "Redo (ctrl / cmd + shift + Z)",
  fit: "Align the canvas to the top left corner of all tables",
  zoom: "Reset the zoom",
  dismiss: "Dismiss",
  color: "Color of the table",
  colorNone: "Default color",
  colorAny: "Any color",
  removeTable: "Remove the table",
  removeColumn: "Remove the column",
  pk: "Primary key",
  nullable: "Nullable",
  notNull: "NOT NULL",
  edit: "Double click to edit",
  default:
    "Default value, double click to edit.\nEmpty: no default. NULL, true, 42 are read as such, quote them ('42') for text",
  link: "Drag onto the column this one references",
  grip: "Drag up or down to change the order of columns",
  note: "Write a note",
  point: "Drag to move. Ctrl / cmd / alt + click or double click to remove",
  straighten: "Remove all points of the line",
  removeRelation: "Remove the relation (Delete)",
  relation: "Drag the line to lead it through a point",
};

type TipKey = keyof typeof TIPS;

// what makes an element which is not a button show a tooltip on hover (buttons use interestfor={id})
const hint = (id: string) => ({ popoverTarget: id, "data-popover-hover": "" });

type TipProps = { id: string; where?: string; className?: string; children: React.ReactNode };

function Tip({ id, where = "top", className, children }: TipProps) {
  return (
    <span id={id} popover="hint" data-popover="" className={`${where} dbd-tip${className ? ` ${className}` : ""}`}>
      {children}
    </span>
  );
}

function Tips({ prefix }: { prefix: string }) {
  return (
    <>
      {(Object.keys(TIPS) as TipKey[]).map((key) => (
        <Tip key={key} id={prefix + key}>
          {TIPS[key]}
        </Tip>
      ))}
    </>
  );
}

const cssLength = (value: number | string) => (typeof value === "number" ? `${value}px` : value);

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const fit = (map: PositionMap, padding: number, zoom = 1): View => {
  const corner = topLeft(map);
  return { x: padding - corner.x * zoom, y: padding - corner.y * zoom, zoom };
};

const isControl = (target: EventTarget | null) =>
  target instanceof Element && target.closest("input, button, .dbd-handle, .dbd-colors") !== null;

/**
 * Follows the pointer until it is released, wherever it goes (listeners on window).
 */
function track(onMove: (e: PointerEvent) => void, onUp: (e: PointerEvent) => void) {
  const up = (e: PointerEvent) => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    onUp(e);
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
}

export default function DbDiagram(props: DbDiagramProps) {
  const { schemas: schema, positions, notes, className } = props;

  const checkedSchema = useMemo(() => validateSchema(schema), [schema]);
  const checkedPositions = useMemo(
    () => (positions === undefined ? undefined : validatePositions(positions)),
    [positions],
  );

  const cls = `dbd${className ? ` ${className}` : ""}`;

  const checkedNotes = useMemo(() => (notes === undefined ? undefined : validateNotes(notes)), [notes]);

  if (!checkedSchema.ok || (checkedPositions && !checkedPositions.ok) || (checkedNotes && !checkedNotes.ok)) {
    return (
      <div className={cls}>
        <div className="dbd-invalid">
          {!checkedSchema.ok && <Issues title="Invalid schema" issues={checkedSchema.issues} />}
          {checkedPositions && !checkedPositions.ok && (
            <Issues title="Invalid positions" issues={checkedPositions.issues} />
          )}
          {checkedNotes && !checkedNotes.ok && <Issues title="Invalid notes" issues={checkedNotes.issues} />}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cls}
      style={
        {
          ...SIZES,
          "--dbd-note-max-width": cssLength(props.noteMaxWidth ?? 320),
          "--dbd-note-max-height": cssLength(props.noteMaxHeight ?? 240),
        } as CSSProperties
      }
    >
      <Canvas
        schema={checkedSchema.value}
        positions={checkedPositions?.value}
        notes={checkedNotes?.value}
        onNotes={props.onNotes}
        onSchemas={props.onSchemas}
        onPositions={props.onPositions}
        viewPadding={props.viewPadding ?? 24}
        generateName={props.generateName ?? defaultGenerateName}
      />
    </div>
  );
}

function Issues({ title, issues }: { title: string; issues: Issue[] }) {
  return (
    <section>
      <h2>{title}</h2>
      <ul>
        {issues.map((issue, i) => (
          <li key={i}>
            {issue.path && <code>{issue.path}</code>} {issue.message}
          </li>
        ))}
      </ul>
    </section>
  );
}

type CanvasProps = {
  schema: DbSchema;
  positions: DbPositions | undefined;
  notes: DbNotes | undefined;
  onNotes: DbDiagramProps["onNotes"];
  onSchemas: DbDiagramProps["onSchemas"];
  onPositions: DbDiagramProps["onPositions"];
  viewPadding: number;
  generateName: () => string;
};

function Canvas(props: CanvasProps) {
  const { schema, positions, notes, onSchemas, onPositions, onNotes, viewPadding, generateName } = props;
  // the hidden <input type="file"> behind the "Load" menu
  const fileRef = useRef<HTMLInputElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  // used only when the positions are not given through the prop
  const [local, setLocal] = useState<DbPositions>();
  const layout = positions ?? local;
  const resolved = useMemo(() => resolvePositions(schema, layout), [schema, layout]);
  // lines led by hand, as they are in the positions
  const routes = useMemo(() => readRoutes(layout), [layout]);

  const [view, setView] = useState<View>(() => fit(resolved, viewPadding));
  // the table being dragged, it becomes a part of the positions when it is dropped
  const [drag, setDrag] = useState<{ name: string; at: Point } | null>(null);
  // the relation being drawn
  const [link, setLink] = useState<{ from: ColumnRef; to: Point } | null>(null);
  // the line being led: its points while one of them is dragged, it becomes a part of the positions on release
  const [bend, setBend] = useState<Route | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  // the line under the pointer: its points are shown
  const [hot, setHot] = useState<number | null>(null);
  // prefix of ids of the shared tooltips of this instance
  const tid = useId();
  const [widths, setWidths] = useState<Record<string, number>>({});
  // tables brought to the front by touching them, the last one is on the top
  const [raised, setRaised] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  // a message which is not an error: where the files were saved
  const [info, setInfo] = useState<string | null>(null);
  // undo: the states before each operation, the last one is the most recent. redo: the states which were undone
  // used only when the notes are not given through the prop
  const [localNotes, setLocalNotes] = useState<DbNotes>();
  const notesDoc = notes ?? localNotes ?? EMPTY_NOTES;
  // the column being dragged to another place in its table: `from` where it was, `to` where it is now
  const [sort, setSort] = useState<{ table: string; from: number; to: number } | null>(null);
  // the note being written in <NoteDialog />: of a table or of its column
  const [noting, setNoting] = useState<{ table: string; column?: string } | null>(null);
  const [history, setHistory] = useState<{ undo: Snapshot[]; redo: Snapshot[] }>({ undo: [], redo: [] });
  // was the last press of the pointer inside of the component: then the keyboard shortcuts of the history are ours
  const active = useRef(false);

  const at = (name: string): Point => (drag?.name === name ? drag.at : resolved[name]);
  const span = (name: string) => ({ x: at(name).x, w: widths[name] ?? FALLBACK_W });

  // width of the tables is the only thing taken from the DOM (the observer also reports the initial size)
  useLayoutEffect(() => {
    const els = [...(viewportRef.current?.querySelectorAll<HTMLElement>("[data-dbd-box]") ?? [])];
    const observer = new ResizeObserver(() => {
      setWidths((prev) => {
        const next: Record<string, number> = {};
        for (const el of els) next[el.dataset.dbdBox!] = el.offsetWidth;
        const names = Object.keys(next);
        const same = names.length === Object.keys(prev).length && names.every((name) => prev[name] === next[name]);
        return same ? prev : next;
      });
    });
    for (const el of els) observer.observe(el);
    return () => observer.disconnect();
  }, [schema]);

  // wheel: move the canvas, with ctrl/cmd (and pinch on a touchpad): zoom around the pointer.
  // Registered by hand because React registers "wheel" as passive, which can't stop the page from scrolling.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      // over a tooltip (the one of a long note is scrolled): the wheel is its own, not of the canvas
      if (e.target instanceof Element && e.target.closest("[popover]")) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const { deltaX, deltaY } = e;
      const zooming = e.ctrlKey || e.metaKey;
      setView((v) => {
        if (!zooming) return { ...v, x: v.x - deltaX, y: v.y - deltaY };
        const zoom = clamp(v.zoom * Math.exp(-deltaY * 0.01), ZOOM_MIN, ZOOM_MAX);
        const k = zoom / v.zoom;
        return { zoom, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // ---- emitting

  const emit = (nextSchema: DbSchema | null, nextPositions: DbPositions | null, nextNotes: DbNotes | null) => {
    if (nextSchema) onSchemas?.(nextSchema);
    if (nextPositions) {
      setLocal(nextPositions);
      onPositions?.(nextPositions);
    }
    if (nextNotes) {
      setLocalNotes(nextNotes);
      onNotes?.(nextNotes);
    }
  };

  // the positions are a full document also when the parent never gave any (cascade): what is seen is what is kept
  const snapshot = (): Snapshot => ({ schema, positions: toPositions(schema, resolved, routes), notes: notesDoc });

  /**
   * One operation of the user: a new schema, new positions, new notes or any of them together (null: not changed). Everything what changes
   * the documents goes through here: it refuses a schema which is not valid, remembers the state from before
   * as one step of the history and emits.
   */
  const apply = (nextSchema: DbSchema | null, nextPositions: DbPositions | null, nextNotes: DbNotes | null = null) => {
    if (nextSchema) {
      const result = validateSchema(nextSchema);
      if (!result.ok) {
        setNotice(result.issues.map(formatIssue).join("; "));
        return false;
      }
    }
    setNotice(null);
    setHistory((h) => ({ undo: [...h.undo, snapshot()].slice(-HISTORY_LIMIT), redo: [] }));
    emit(nextSchema, nextPositions, nextNotes);
    return true;
  };

  // one step back ("undo") or forward ("redo"): the current state goes to the other stack
  const travel = (direction: "undo" | "redo") => {
    const stack = history[direction];
    if (!stack.length) return;
    const target = stack[stack.length - 1];
    const now = snapshot();
    const other = direction === "undo" ? "redo" : "undo";
    setHistory({ ...history, [direction]: stack.slice(0, -1), [other]: [...history[other], now] });
    setSelected(null);
    setNoting(null);
    setNotice(null);
    // only what really differs is emitted: undoing a change of the schema doesn't touch the positions
    emit(
      same(target.schema, now.schema) ? null : target.schema,
      same(target.positions, now.positions) ? null : target.positions,
      same(target.notes, now.notes) ? null : target.notes,
    );
  };

  // Shortcuts of the history. On the document, not on the component: an operation often removes the element
  // which had the focus (a button of a removed table), the next ctrl + Z still has to work.
  useEffect(() => {
    const root = viewportRef.current?.parentElement;
    const onPointerDown = (e: PointerEvent) => {
      active.current = e.target instanceof Node && !!root?.contains(e.target);
    };
    const onKey = (e: KeyboardEvent) => {
      if (!active.current || !(e.ctrlKey || e.metaKey) || e.altKey) return;
      // text fields have their own undo
      const el = e.target;
      if (el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      const key = e.key.toLowerCase();
      const direction = key === "z" ? (e.shiftKey ? "redo" : "undo") : key === "y" ? "redo" : null;
      if (!direction) return;
      e.preventDefault();
      travel(direction);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKey);
    };
  });

  const layoutOf = (map: PositionMap, of: DbSchema = schema, lines: Route[] = routes) => toPositions(of, map, lines);

  // ---- pointer

  const toWorld = (v: View, clientX: number, clientY: number): Point => {
    const rect = viewportRef.current!.getBoundingClientRect();
    return { x: (clientX - rect.left - v.x) / v.zoom, y: (clientY - rect.top - v.y) / v.zoom };
  };

  const startPan = (e: ReactPointerEvent) => {
    if (e.button !== 0 && e.button !== 1) return;
    setSelected(null);
    const start = view;
    const sx = e.clientX;
    const sy = e.clientY;
    track(
      (ev) => setView((v) => ({ ...v, x: start.x + ev.clientX - sx, y: start.y + ev.clientY - sy })),
      () => {},
    );
  };

  const startTableDrag = (e: ReactPointerEvent, name: string) => {
    // the pointer went down on a table: the canvas shouldn't move
    e.stopPropagation();
    setRaised((list) => [...list.filter((n) => n !== name), name]);
    if (e.button !== 0 || isControl(e.target)) return;

    const origin = resolved[name];
    const zoom = view.zoom;
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;

    const where = (ev: PointerEvent): Point => ({
      x: Math.round(origin.x + (ev.clientX - sx) / zoom),
      y: Math.round(origin.y + (ev.clientY - sy) / zoom),
    });

    track(
      (ev) => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < DRAG_THRESHOLD) return;
        moved = true;
        setDrag({ name, at: where(ev) });
      },
      (ev) => {
        setDrag(null);
        if (!moved) return;
        const to = where(ev);
        const delta = { x: to.x - origin.x, y: to.y - origin.y };
        apply(null, layoutOf({ ...resolved, [name]: to }, schema, shiftRoutes(routes, name, delta)));
      },
    );
  };

  const startLink = (e: ReactPointerEvent, from: ColumnRef) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const v = view;
    setLink({ from, to: toWorld(v, e.clientX, e.clientY) });
    track(
      (ev) => setLink({ from, to: toWorld(v, ev.clientX, ev.clientY) }),
      (ev) => {
        setLink(null);
        const row = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-dbd-column]");
        if (!row || !viewportRef.current?.contains(row)) return;
        const to = { table: row.dataset.dbdTable!, column: row.dataset.dbdColumn! };
        if (to.table === from.table && to.column === from.column) return;
        apply(addRelation(schema, from, to), null);
      },
    );
  };

  // follows the pointer with the points `make` builds for where the pointer is, emits them on release
  const dragPoints = (e: ReactPointerEvent, relation: Relation, make: (pointer: Point) => Point[]) => {
    const v = view;
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;
    const points = (ev: PointerEvent) => make(toWorld(v, ev.clientX, ev.clientY));
    track(
      (ev) => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < DRAG_THRESHOLD) return;
        moved = true;
        setBend({ from: relation.from, to: relation.to, points: points(ev) });
      },
      (ev) => {
        setBend(null);
        if (!moved) return;
        apply(null, layoutOf(resolved, schema, setRoute(routes, relation.from, relation.to, points(ev))));
      },
    );
  };

  // pressing a line selects it, dragging it adds a point where it was grabbed
  const startLineDrag = (e: ReactPointerEvent, i: number, relation: Relation, segments: Segment[]) => {
    e.stopPropagation();
    setSelected(i);
    if (e.button !== 0) return;
    const points = findRoute(routes, relation.from, relation.to)?.points ?? [];
    const index = nearestSegment(segments, toWorld(view, e.clientX, e.clientY));
    dragPoints(e, relation, (pointer) => [...points.slice(0, index), pointer, ...points.slice(index)]);
  };

  const removePoint = (relation: Relation, index: number) => {
    const points = findRoute(routes, relation.from, relation.to)?.points ?? [];
    const rest = points.filter((_, j) => j !== index);
    apply(null, layoutOf(resolved, schema, setRoute(routes, relation.from, relation.to, rest)));
  };

  const startPointDrag = (e: ReactPointerEvent, i: number, relation: Relation, index: number) => {
    e.stopPropagation();
    setSelected(i);
    if (e.ctrlKey || e.metaKey || e.altKey) return removePoint(relation, index);
    if (e.button !== 0) return;
    const points = findRoute(routes, relation.from, relation.to)?.points ?? [];
    dragPoints(e, relation, (pointer) => points.map((point, j) => (j === index ? pointer : point)));
  };

  const straighten = (relation: Relation) => {
    apply(null, layoutOf(resolved, schema, setRoute(routes, relation.from, relation.to, [])));
  };

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return;
    if ((e.key === "Delete" || e.key === "Backspace") && selected !== null && selected < schema.relations.length) {
      e.preventDefault();
      deleteRelation(selected);
    }
    if (e.key === "Escape") setSelected(null);
  };

  // ---- changes of the structure

  const createTable = () => {
    const { schema: next, name } = addTable(schema);
    // in the top left corner of what is visible now
    const corner = { x: Math.round((40 - view.x) / view.zoom), y: Math.round((40 - view.y) / view.zoom) };
    apply(next, layoutOf({ ...resolved, [name]: corner }, next));
  };

  // the notes to emit with a change of the schema: without what is gone, null when nothing changes in them
  const notesFor = (next: DbSchema, candidate: DbNotes = notesDoc) => {
    const pruned = pruneNotes(next, candidate);
    return same(pruned, notesDoc) ? null : pruned;
  };

  const rename = (from: string, to: string) => {
    const next = renameTable(schema, from, to);
    const lines = mapRouteRefs(routes, (ref) => (ref.table === from ? { ...ref, table: to } : ref));
    const layout = layoutOf({ ...resolved, [to]: resolved[from] }, next, lines);
    if (!apply(next, layout, notesFor(next, renameTableNotes(notesDoc, from, to)))) return;
    setRaised((list) => list.map((n) => (n === from ? to : n)));
  };

  // the positions without the lines of relations which are gone, null when there is nothing to forget
  const forgetRoutes = (next: DbSchema) => {
    const gone = routes.some((route) => !next.relations.some((r) => findRoute([route], r.from, r.to)));
    return gone ? layoutOf(resolved, next) : null;
  };

  const deleteTable = (name: string) => {
    const next = removeTable(schema, name);
    if (apply(next, layoutOf(resolved, next), notesFor(next))) setSelected(null);
  };

  const changeColumn = (table: string, column: string, patch: Partial<Column>) => {
    const next = updateColumn(schema, table, column, patch);
    const name = patch.name;
    // renamed: the lines of its relations are kept under the new name
    const is = (ref: ColumnRef) => ref.table === table && ref.column === column;
    const renamed = name !== undefined && name !== column && routes.some((route) => is(route.from) || is(route.to));
    const lines = renamed ? mapRouteRefs(routes, (ref) => (is(ref) ? { ...ref, column: name } : ref)) : null;
    const moved = name !== undefined && name !== column ? renameColumnNotes(notesDoc, table, column, name) : notesDoc;
    apply(next, lines && layoutOf(resolved, next, lines), notesFor(next, moved));
  };

  // dragging the grip of a column: it takes the place of the column the pointer is over, on release it stays there
  const startColumnDrag = (e: ReactPointerEvent, tableName: string, from: number) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const count = schema.tables.find((t) => t.name === tableName)?.columns.length ?? 0;
    const top = resolved[tableName].y + BORDER + HEADER_H;
    const v = view;
    const index = (ev: PointerEvent) =>
      clamp(Math.floor((toWorld(v, ev.clientX, ev.clientY).y - top) / ROW_H), 0, count - 1);
    setSort({ table: tableName, from, to: from });
    track(
      (ev) => setSort({ table: tableName, from, to: index(ev) }),
      (ev) => {
        setSort(null);
        const to = index(ev);
        if (to !== from) apply(moveColumn(schema, tableName, from, to), null);
      },
    );
  };

  // null removes the note
  const saveNote = (table: string, column: string | undefined, note: Note | null) => {
    setNoting(null);
    const next = notesFor(schema, setNote(notesDoc, table, column, note));
    if (next) apply(null, null, next);
  };

  const deleteColumn = (table: string, column: string) => {
    const next = removeColumn(schema, table, column);
    if (apply(next, forgetRoutes(next), notesFor(next))) setSelected(null);
  };

  const deleteRelation = (index: number) => {
    const next = removeRelation(schema, index);
    if (apply(next, forgetRoutes(next))) setSelected(null);
  };

  // ---- files

  const save = (format: Format) => {
    const documents = { schema, positions: snapshot().positions, notes: pruneNotes(schema, notesDoc) };
    setInfo(null);
    saveDocuments(documents, format, generateName())
      .then((message) => setInfo(message ?? null))
      .catch((e: unknown) => setNotice(String(e)));
  };

  // opens the file picker of the browser, what was picked comes to load()
  const pick = (accept: string, multiple: boolean) => {
    const input = fileRef.current;
    if (!input) return;
    input.accept = accept;
    input.multiple = multiple;
    // so picking the same file again is a change too
    input.value = "";
    input.click();
  };

  // One operation: what the files have replaces what is here, documents which were not in the files stay.
  // Anything wrong in any of the files: nothing is loaded.
  const load = async (files: File[]) => {
    if (!files.length) return;
    const { documents, errors } = await readFiles(files);
    if (errors.length) return setNotice(errors.join("; "));
    const nextSchema = documents.schema ?? schema;
    const nextNotes = documents.notes ? pruneNotes(nextSchema, documents.notes) : notesFor(nextSchema);
    if (!apply(documents.schema ?? null, documents.positions ?? null, nextNotes)) return;
    setSelected(null);
    // the tables can be anywhere now: back to their top left corner
    setView((v) => fit(resolvePositions(nextSchema, documents.positions ?? layout), viewPadding, v.zoom));
  };

  // choosing an item closes the menu
  const closeMenu = (e: React.MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("button")) e.currentTarget.hidePopover();
  };

  // ---- render

  // what is drawn: the schema with the column being dragged already at its new place
  const drawn = sort ? moveColumn(schema, sort.table, sort.from, sort.to) : schema;
  const byName = new Map(drawn.tables.map((table) => [table.name, table]));

  const palette = tableColors(schema);

  // the lines as they are right now: following the table being dragged, with the line being led on top
  let shown = routes;
  if (drag) {
    const origin = resolved[drag.name];
    shown = shiftRoutes(shown, drag.name, { x: drag.at.x - origin.x, y: drag.at.y - origin.y });
  }
  if (bend) shown = setRoute(shown, bend.from, bend.to, bend.points);

  const ends = (relation: Relation, points: Point[]): [Anchor, Anchor] | undefined => {
    const a = byName.get(relation.from.table);
    const b = byName.get(relation.to.table);
    if (!a || !b) return undefined;
    const ay = columnY(a, at(a.name), relation.from.column);
    const by = columnY(b, at(b.name), relation.to.column);
    if (ay === undefined || by === undefined) return undefined;
    return sides(span(a.name), ay, span(b.name), by, points);
  };

  // the line being drawn leaves the side of the table the pointer is on and ends under the pointer
  const linkPath = () => {
    if (!link) return undefined;
    const table = byName.get(link.from.table);
    const y = table && columnY(table, at(link.from.table), link.from.column);
    if (y === undefined) return undefined;
    const s = span(link.from.table);
    const right = link.to.x >= s.x + s.w / 2;
    const from: Anchor = { x: right ? s.x + s.w : s.x, y, dir: right ? 1 : -1 };
    const dir = right ? -1 : 1;
    const to: Anchor = { x: link.to.x - dir * STUB, y: link.to.y, dir };
    return `${endMark(from, "many")} ${segmentsPath(routeSegments(from, to))}`;
  };

  const linking = linkPath();

  // every relation which can be drawn, with its geometry
  const lines = schema.relations.flatMap((relation, i) => {
    const points = findRoute(shown, relation.from, relation.to)?.points ?? [];
    const pair = ends(relation, points);
    if (!pair) return [];
    const [from, to] = pair;
    return [{ relation, i, points, from, to, segments: routeSegments(from, to, points) }];
  });

  const background: CSSProperties = {
    backgroundPosition: `${view.x}px ${view.y}px`,
    backgroundSize: `${GRID * view.zoom}px ${GRID * view.zoom}px`,
  };

  return (
    <>
      <div
        ref={viewportRef}
        className={`dbd-viewport${link ? " dbd-linking" : ""}`}
        style={background}
        tabIndex={0}
        onPointerDown={startPan}
        onKeyDown={onKeyDown}
      >
        <div className="dbd-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}>
          <svg className="dbd-relations">
            {lines.map(({ relation, i, from, to, segments }) => {
              const d = segmentsPath(segments);
              return (
                <g
                  key={i}
                  className={`dbd-relation${selected === i ? " dbd-selected" : ""}`}
                  onPointerEnter={() => setHot(i)}
                  onPointerLeave={() => setHot((h) => (h === i ? null : h))}
                >
                  <path className="dbd-relation-line" d={d} />
                  <path
                    className="dbd-relation-line"
                    d={endMark(from, relation.kind === "one-to-one" ? "one" : "many")}
                  />
                  <path className="dbd-relation-line" d={endMark(to, "one")} />
                  <path
                    className="dbd-relation-hit"
                    d={d}
                    onPointerDown={(e) => startLineDrag(e, i, relation, segments)}
                  />
                </g>
              );
            })}
          </svg>

          {/* What can be pressed on a line. Html, not svg: a tooltip can't be anchored to an svg element */}
          {lines.map(({ relation, i, points, segments }) => {
            const middle = segmentsMiddle(segments);
            const isSelected = selected === i;
            return (
              <div key={i} className="dbd-relation-controls">
                {points.map((point, j) => (
                  <span
                    key={j}
                    // always there, so the pointer coming from the line doesn't lose it: only shown or not
                    className={`dbd-waypoint${isSelected || hot === i ? " dbd-on" : ""}`}
                    style={{ left: point.x, top: point.y }}
                    onPointerDown={(e) => startPointDrag(e, i, relation, j)}
                    onDoubleClick={() => removePoint(relation, j)}
                    onContextMenu={(e) => e.preventDefault()}
                    {...hint(`${tid}point`)}
                  />
                ))}
                {isSelected && !bend && (
                  <div
                    className="dbd-relation-bar"
                    // above the line, not on it: the line under it stays free to be grabbed
                    style={{ left: middle.x, top: middle.y - 22 }}
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <span className="dbd-relation-label" {...hint(`${tid}relation`)}>
                      {relation.name ? `${relation.name}: ` : ""}
                      {relation.from.table}.{relation.from.column} → {relation.to.table}.{relation.to.column}
                    </span>
                    {points.length > 0 && (
                      <button
                        type="button"
                        className="dbd-relation-button dbd-relation-reset"
                        aria-label={TIPS.straighten}
                        interestfor={`${tid}straighten`}
                        onClick={() => straighten(relation)}
                      >
                        ↺
                      </button>
                    )}
                    <button
                      type="button"
                      className="dbd-relation-button dbd-relation-remove"
                      aria-label={TIPS.removeRelation}
                      interestfor={`${tid}removeRelation`}
                      onClick={() => deleteRelation(i)}
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {drawn.tables.map((table) => (
            <TableBox
              key={table.name}
              table={table}
              at={at(table.name)}
              zIndex={raised.indexOf(table.name) + 1}
              dragging={drag?.name === table.name}
              tid={tid}
              onPointerDown={(e) => startTableDrag(e, table.name)}
              onRename={(name) => rename(table.name, name)}
              onRemove={() => deleteTable(table.name)}
              onAddColumn={() => apply(addColumn(schema, table.name), null)}
              palette={palette}
              onColor={(color) => apply(setTableColor(schema, table.name, color), null)}
              onUpdateColumn={(column, patch) => changeColumn(table.name, column, patch)}
              onRemoveColumn={(column) => deleteColumn(table.name, column)}
              onStartLink={(e, column) => startLink(e, { table: table.name, column })}
              sorting={sort?.table === table.name ? sort.to : null}
              onStartSort={(e, index) => startColumnDrag(e, table.name, index)}
              notes={Object.hasOwn(notesDoc.tables, table.name) ? notesDoc.tables[table.name] : undefined}
              onNote={(column) => setNoting({ table: table.name, column })}
            />
          ))}

          {linking && (
            <svg className="dbd-relations dbd-relations-top">
              <path className="dbd-relation-line dbd-relation-draft" d={linking} />
            </svg>
          )}
        </div>
      </div>

      <div className="dbd-toolbar">
        <button type="button" popoverTarget={`${tid}menu-save`}>
          Save ▾
        </button>
        <ul id={`${tid}menu-save`} className="dbd-menu top-left" popover="auto" data-popover="" onClick={closeMenu}>
          <li>
            <button type="button" onClick={() => save("files")}>
              Separate JSON files
              <small>[name]/schema.json, positions.json, notes.json</small>
              <small className="dbd-menu-warning">⚠ {filesWarning()}</small>
            </button>
          </li>
          <li>
            <button type="button" onClick={() => save("zip")}>
              Zip archive
              <small>[name].zip with the directory [name]/ in it</small>
            </button>
          </li>
          <li>
            <button type="button" onClick={() => save("combined")}>
              One combined JSON
              <small>[name].json: {"{ schema, positions, notes }"}</small>
            </button>
          </li>
        </ul>
        <button type="button" popoverTarget={`${tid}menu-load`}>
          Load ▾
        </button>
        <ul id={`${tid}menu-load`} className="dbd-menu top-left" popover="auto" data-popover="" onClick={closeMenu}>
          <li>
            <button type="button" onClick={() => pick(".json,application/json", true)}>
              Separate JSON files…
              <small>any of schema.json, positions.json, notes.json</small>
            </button>
          </li>
          <li>
            <button type="button" onClick={() => pick(".zip,application/zip", false)}>
              Zip archive…
              <small>with these files in it</small>
            </button>
          </li>
          <li>
            <button type="button" onClick={() => pick(".json,application/json", false)}>
              One combined JSON…
              <small>{"{ schema, positions, notes }"}</small>
            </button>
          </li>
        </ul>
        <input
          ref={fileRef}
          type="file"
          hidden
          aria-label="Files to load"
          onChange={(e) => load([...(e.target.files ?? [])])}
        />
        <button type="button" interestfor={`${tid}undo`} disabled={!history.undo.length} onClick={() => travel("undo")}>
          ↶ Undo
        </button>
        <button type="button" interestfor={`${tid}redo`} disabled={!history.redo.length} onClick={() => travel("redo")}>
          ↷ Redo
        </button>
        <button type="button" onClick={createTable}>
          + Table
        </button>
        <button
          type="button"
          interestfor={`${tid}fit`}
          onClick={() => setView((v) => fit(resolved, viewPadding, v.zoom))}
        >
          ↖ Top left
        </button>
        <button type="button" interestfor={`${tid}zoom`} onClick={() => setView(fit(resolved, viewPadding, 1))}>
          {Math.round(view.zoom * 100)}%
        </button>
      </div>

      {info && !notice && (
        <div className="dbd-notice dbd-info" role="status">
          <span>{info}</span>
          <button type="button" aria-label={TIPS.dismiss} interestfor={`${tid}dismiss`} onClick={() => setInfo(null)}>
            ×
          </button>
        </div>
      )}

      {notice && (
        <div className="dbd-notice" role="alert">
          <span>{notice}</span>
          <button type="button" aria-label={TIPS.dismiss} interestfor={`${tid}dismiss`} onClick={() => setNotice(null)}>
            ×
          </button>
        </div>
      )}

      <NoteDialog
        open={noting !== null}
        subject={noting ? (noting.column === undefined ? noting.table : `${noting.table}.${noting.column}`) : ""}
        note={noting ? getNote(notesDoc, noting.table, noting.column) : undefined}
        onSave={(note) => noting && saveNote(noting.table, noting.column, note)}
        onCancel={() => setNoting(null)}
      />

      <Tips prefix={tid} />
    </>
  );
}

type TableBoxProps = {
  table: Table;
  at: Point;
  zIndex: number;
  dragging: boolean;
  // prefix of ids of the shared tooltips (TIPS)
  tid: string;
  onPointerDown: (e: ReactPointerEvent) => void;
  // colors used by tables of the schema, offered to pick from
  palette: string[];
  // undefined: back to the default color
  onColor: (color: string | undefined) => void;
  onRename: (name: string) => void;
  onRemove: () => void;
  onAddColumn: () => void;
  onUpdateColumn: (column: string, patch: Partial<Column>) => void;
  onRemoveColumn: (column: string) => void;
  onStartLink: (e: ReactPointerEvent, column: string) => void;
  // index of the column being dragged to another place (where it is now), null: none
  sorting: number | null;
  onStartSort: (e: ReactPointerEvent, index: number) => void;
  notes: TableNotes | undefined;
  // the pencil was pressed: of the table (no column) or of a column
  onNote: (column?: string) => void;
};

// <input type="color"> takes only #rrggbb, a color of a table can be any css color
const toHex = (color: string | undefined) => {
  if (color && /^#[0-9a-f]{6}$/i.test(color)) return color;
  if (color && /^#[0-9a-f]{3}$/i.test(color)) return `#${[...color.slice(1)].map((c) => c + c).join("")}`;
  return "#2f6fed";
};

function TableBox(props: TableBoxProps) {
  const { table, at, zIndex, dragging, tid, palette, onColor, notes } = props;
  // prefix of ids of the tooltips only this table has: comments, colors
  const own = useId();

  const [picking, setPicking] = useState(false);
  // the color while it is being chosen in the picker of the browser, the schema gets it when the picker is done
  const [preview, setPreview] = useState<string | null>(null);
  const colorRef = useRef<HTMLSpanElement>(null);
  const wheelRef = useRef<HTMLInputElement>(null);

  // pressing anywhere else closes the palette
  useEffect(() => {
    if (!picking) return;
    const close = (e: PointerEvent) => {
      if (!(e.target instanceof Node && colorRef.current?.contains(e.target))) setPicking(false);
    };
    window.addEventListener("pointerdown", close, true);
    return () => window.removeEventListener("pointerdown", close, true);
  }, [picking]);

  // "change" of the DOM (not of React, which is "input"): fired once, when the picker of the browser is done
  useEffect(() => {
    const wheel = wheelRef.current;
    if (!wheel) return;
    const commit = () => {
      setPreview(null);
      onColor(wheel.value);
    };
    wheel.addEventListener("change", commit);
    return () => wheel.removeEventListener("change", commit);
  });

  const color = preview ?? table.color;
  const style = { left: at.x, top: at.y, zIndex, "--dbd-table-color": color } as CSSProperties;

  const pick = (next: string | undefined) => {
    setPicking(false);
    if (next !== table.color) onColor(next);
  };

  return (
    <div
      data-dbd-box={table.name}
      className={`dbd-table${dragging ? " dbd-dragging" : ""}`}
      style={style}
      onPointerDown={props.onPointerDown}
    >
      <div className="dbd-header" {...(table.comment ? hint(`${own}comment`) : {})}>
        <span className="dbd-color" ref={colorRef}>
          <button
            type="button"
            className="dbd-color-dot"
            aria-label={TIPS.color}
            interestfor={`${tid}color`}
            onClick={() => setPicking((v) => !v)}
          />
          {picking && (
            <div className="dbd-colors">
              <button
                type="button"
                className={`dbd-swatch dbd-swatch-none${table.color ? "" : " dbd-on"}`}
                aria-label={TIPS.colorNone}
                interestfor={`${tid}colorNone`}
                onClick={() => pick(undefined)}
              />
              {palette.map((c, i) => (
                <button
                  key={c}
                  type="button"
                  className={`dbd-swatch${c === table.color ? " dbd-on" : ""}`}
                  style={{ background: c }}
                  aria-label={c}
                  interestfor={`${own}color${i}`}
                  onClick={() => pick(c)}
                />
              ))}
              {palette.map((c, i) => (
                <Tip key={c} id={`${own}color${i}`}>
                  {c}
                </Tip>
              ))}
              <label className="dbd-swatch dbd-swatch-wheel" {...hint(`${tid}colorAny`)}>
                <input ref={wheelRef} type="color" value={toHex(color)} onChange={(e) => setPreview(e.target.value)} />
              </label>
            </div>
          )}
        </span>
        <Editable className="dbd-table-name" value={table.name} tip={`${tid}edit`} onCommit={props.onRename} />
        <NoteButton note={notes?.note} id={`${own}note`} tid={tid} onClick={() => props.onNote()} />
        <button
          type="button"
          className="dbd-icon"
          aria-label={TIPS.removeTable}
          interestfor={`${tid}removeTable`}
          onClick={props.onRemove}
        >
          ×
        </button>
        {table.comment && (
          <Tip id={`${own}comment`} where="top-left">
            {table.comment}
          </Tip>
        )}
      </div>

      {table.columns.map((column, i) => (
        <div
          key={column.name}
          className={`dbd-row${props.sorting === i ? " dbd-sorting" : ""}`}
          data-dbd-table={table.name}
          data-dbd-column={column.name}
          {...(column.comment ? hint(`${own}comment${i}`) : {})}
        >
          {column.comment && (
            <Tip id={`${own}comment${i}`} where="left">
              {column.comment}
            </Tip>
          )}
          <span className="dbd-grip" {...hint(`${tid}grip`)} onPointerDown={(e) => props.onStartSort(e, i)}>
            ⋮⋮
          </span>
          <button
            type="button"
            className={`dbd-flag${column.primaryKey ? " dbd-on" : ""}`}
            interestfor={`${tid}pk`}
            onClick={() => props.onUpdateColumn(column.name, { primaryKey: column.primaryKey ? undefined : true })}
          >
            PK
          </button>
          <Editable
            className="dbd-column-name"
            value={column.name}
            tip={`${tid}edit`}
            onCommit={(name) => props.onUpdateColumn(column.name, { name })}
          />
          <Editable
            className="dbd-column-type"
            value={column.type}
            tip={`${tid}edit`}
            onCommit={(type) => props.onUpdateColumn(column.name, { type })}
          />
          <Editable
            className={`dbd-column-default${column.default === undefined ? " dbd-unset" : ""}`}
            value={formatDefault(column.default)}
            prefix="= "
            allowEmpty
            tip={`${tid}default`}
            onCommit={(text) =>
              props.onUpdateColumn(column.name, { default: text === "" ? undefined : parseDefault(text) })
            }
          />
          <button
            type="button"
            className={`dbd-flag${column.nullable ? " dbd-on" : ""}`}
            interestfor={`${tid}${column.nullable ? "nullable" : "notNull"}`}
            onClick={() => props.onUpdateColumn(column.name, { nullable: column.nullable ? undefined : true })}
          >
            N
          </button>
          <NoteButton
            note={notes?.columns && Object.hasOwn(notes.columns, column.name) ? notes.columns[column.name] : undefined}
            id={`${own}note${i}`}
            tid={tid}
            onClick={() => props.onNote(column.name)}
          />
          <button
            type="button"
            className="dbd-icon"
            aria-label={TIPS.removeColumn}
            interestfor={`${tid}removeColumn`}
            onClick={() => props.onRemoveColumn(column.name)}
          >
            ×
          </button>
          <span
            className="dbd-handle"
            {...hint(`${tid}link`)}
            onPointerDown={(e) => props.onStartLink(e, column.name)}
          />
        </div>
      ))}

      <div className="dbd-footer">
        <button type="button" onClick={props.onAddColumn}>
          + column
        </button>
      </div>
    </div>
  );
}

/**
 * The pencil of a table or of a column: opens the dialog of its note (<NoteDialog />). Always visible when there is a note
 * (its tooltip is the note then, rendered by <NoteView />), otherwise only when the row is hovered.
 */
function NoteButton(props: { note: Note | undefined; id: string; tid: string; onClick: () => void }) {
  const { note, id, tid, onClick } = props;
  return (
    <>
      <button
        type="button"
        className={`dbd-icon dbd-note-button${note ? " dbd-on" : ""}`}
        aria-label={TIPS.note}
        interestfor={note ? id : `${tid}note`}
        onClick={onClick}
      >
        ✎
      </button>
      {note && (
        <Tip id={id} className="dbd-tip-note">
          <NoteView note={note} />
        </Tip>
      )}
    </>
  );
}

/**
 * Text which turns into an input on double click. Enter or leaving the input commits, Escape cancels.
 * Unchanged values are not committed, empty ones only with allowEmpty.
 */
type EditableProps = {
  value: string;
  className: string;
  onCommit: (value: string) => void;
  // shown before the value, not a part of what is edited
  prefix?: string;
  // default: false = an empty text is not committed
  allowEmpty?: boolean;
  // id of the tooltip
  tip: string;
};

function Editable({ value, className, onCommit, prefix, allowEmpty, tip }: EditableProps) {
  const [draft, setDraft] = useState<string | null>(null);
  // closing by Enter or Escape unmounts the input, which in some browsers fires blur: only the first call counts
  const closed = useRef(false);

  if (draft === null) {
    const open = () => {
      closed.current = false;
      setDraft(value);
    };
    return (
      <span className={className} onDoubleClick={open} {...hint(tip)}>
        {prefix}
        {value}
      </span>
    );
  }

  const close = (commit: boolean) => {
    if (closed.current) return;
    closed.current = true;
    const next = draft.trim();
    setDraft(null);
    if (commit && (next || allowEmpty) && next !== value) onCommit(next);
  };

  return (
    <input
      className={`${className} dbd-input`}
      autoFocus
      value={draft}
      size={Math.max(draft.length, 4)}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => close(true)}
      onKeyDown={(e) => {
        if (e.key === "Enter") close(true);
        if (e.key === "Escape") close(false);
      }}
    />
  );
}
