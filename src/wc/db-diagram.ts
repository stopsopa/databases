/**
 * <db-diagram> - a web component (custom element, shadow DOM, no framework) drawing a
 * relational database: tables and relations between columns on an infinite canvas, in the fashion of the
 * designer of phpMyAdmin. Fully driven by three JSON documents (spec: ./schema.ts).
 *
 *   import "./wc/index.ts";                                   // registers the element
 *
 *   <db-diagram></db-diagram>
 *
 *   const diagram = document.querySelector("db-diagram");
 *   diagram.schemas = schema;                                 // DbSchema: tables, columns, relations (required)
 *   diagram.positions = positions;                            // DbPositions: where each table is (optional)
 *   diagram.meta = meta;                                      // DbMeta: metadata of each table and column,
 *                                                             // their notes first of all (optional)
 *
 *   diagram.addEventListener("schemas", (e) => save(e.detail));     // the new DbSchema, after every change of it
 *   diagram.addEventListener("positions", (e) => save(e.detail));   // positions of ALL tables
 *   diagram.addEventListener("meta", (e) => save(e.detail));        // the whole metadata
 *   const off = diagram.on("schemas", (schema) => ...);             // the same, typed, returns the unsubscribe
 *
 * The properties take objects, never JSON text (what JSON.parse() returned): they are validated and the list of
 * problems is shown instead of the diagram when they are not valid. The events give objects (detail), ready for
 * JSON.stringify(). They bubble and cross shadow roots.
 *
 * How the data flows: the element keeps the documents itself. A change made in the UI updates them, redraws and
 * fires the event of each document which changed. Setting a property replaces that document (the history of
 * undo stays). Without `positions` the tables are laid out in a cascade (./layout.ts), without `meta` there
 * are no notes.
 *
 * Other properties:
 *   renderTable, renderRow   functions drawing a table / a row, to replace how they look and to work with what
 *                            the application keeps with tables and columns (`extra` of the schema, `data` of
 *                            the metadata). Contracts: ./types.ts. Defaults: ./table.ts, ./row.ts
 *   renderNote               fills the tooltip of a note. Default: defaultRenderNote of ./note.ts. Set it
 *                            before the documents: a tooltip is filled when its note is first drawn
 *   css                      css injected into the shadow root (a string, a CSSStyleSheet or an array of them),
 *                            after the styles of the element, so it wins. Classes: ./db-diagram.css
 *   generateName             () => string, names what "Save" saves. Default: defaultGenerateName of ./io.ts
 *   variant                  "compact" | "comfortable" (attribute variant), default "compact". "compact": in
 *                            the fashion of the designer of phpMyAdmin, everything small and close to fit many
 *                            tables in the room there is, relations drawn as straight lines, the controls of
 *                            a row and "+ column" show next to the table while it is hovered. "comfortable":
 *                            the alternative, bigger tables with all controls inside, relations drawn as
 *                            curves. The numbers: METRICS in ./layout.ts, the look: ./db-diagram.css. The
 *                            documents are the same in both
 *   viewPadding              default 24 (attribute view-padding): distance between the top left corner of the
 *                            tables and of the element after the first schema was given
 *   noteMaxWidth, noteMaxHeight   default "50vw", "none" (attributes note-max-width, note-max-height): the biggest
 *                            size of the tooltip of a note, a number is pixels, a string any css length.
 *                            By default as wide as half of the window of the browser (it shows over the page,
 *                            the size of the element doesn't matter) and as tall as its text. A note taller
 *                            than a limit given is scrolled
 *
 * Methods: undo(), redo(), fit() (the canvas back to the top left corner of the tables), save(format),
 * load(files) (see ./io.ts for the formats).
 *
 * Styling from the page (the shadow root keeps everything else out): the --dbd-* variables set on the element,
 * ::part(table | header | row | toolbar), and the `css` property.
 *
 * Type parameter: DbDiagramElement<T>, T describes the three documents and with them `extra` (schema) and `data`
 * (metadata) of tables and columns, see ./types.ts.
 *
 * In the UI: drag a header to move a table (dragged to a border of the viewport, the canvas moves after it),
 * drag the background (or scroll) to move the canvas, ctrl/cmd +
 * scroll to zoom, double click a name, a type or a default value to edit it, drag the dot on the right of
 * a column onto another column to create a relation, click a line to select it (Delete removes it), drag
 * a line to lead it through a point (ctrl / cmd / alt + click a point removes it; with straight lines, variant
 * "compact", the default one, a point being moved snaps to where one of its lines is vertical or horizontal, shift moves it
 * freely), drag the grip of a column
 * to reorder, the pencil writes a note, the dot in a header picks the color. Every operation can be undone
 * (ctrl/cmd + Z, ctrl/cmd + shift + Z). "Save" / "Load" download the documents and load them back.
 *
 * The element fills its parent, which has to have a size.
 */

import { attr, h, keyed, s, text } from "./dom.ts";
import { addColumn, addRelation, addTable, moveColumn, removeColumn, removeRelation, removeTable } from "./edit.ts";
import { renameTable, setTableColor, setTableExtra, tableColors, updateColumn } from "./edit.ts";
import { icon } from "./icons.ts";
import { defaultGenerateName, filesWarning, readFiles, saveDocuments } from "./io.ts";
import type { Format } from "./io.ts";
import { DEFAULT_VARIANT, FALLBACK_W, METRICS, VARIANTS } from "./layout.ts";
import { columnY, endMark, resolvePositions, sides, toPositions, topLeft } from "./layout.ts";
import { findRoute, mapRouteRefs, readRoutes, setRoute, shiftRoutes, shiftRoutesAligned } from "./layout.ts";
import { nearestSegment, routeSegments, segmentsMiddle, segmentsPath, snapPoint, tip } from "./layout.ts";
import type { Anchor, Metrics, PositionMap, Route, Segment, Variant } from "./layout.ts";
import { createJsonDialog } from "./json.ts";
import { createNoteDialog } from "./note.ts";
import {
  EMPTY_META,
  getData,
  getNote,
  pruneMeta,
  renameColumnMeta,
  renameTableMeta,
  setData,
  setNote,
} from "./meta.ts";
import { defaultRenderRow } from "./row.ts";
import { formatIssue, validateMeta, validatePositions, validateSchema } from "./schema.ts";
import type { Column, ColumnRef, DbMeta, DbPositions, DbSchema, Issue, Note, Point, Relation } from "./schema.ts";
import { defaultRenderTable } from "./table.ts";
import { bindTooltips, setTip, sharedTips, TIPS } from "./tips.ts";
import type { ColumnOf, DiagramEvents, DiagramTypes, NoteRenderer, RowProps, RowRenderer } from "./types.ts";
import type { TableOf, TableProps, TableRenderer } from "./types.ts";
import styles from "./db-diagram.css?inline";
import popoverStyles from "./popover/popover.css?inline";

const th = (msg: string) => new Error(`src/wc/db-diagram.ts error: ${msg}`);

type View = { x: number; y: number; zoom: number };

// all documents as they were at some moment
type Snapshot = { schema: DbSchema; positions: DbPositions; meta: DbMeta };

// a relation which can be drawn, with its geometry
type Line = { relation: Relation; i: number; points: Point[]; from: Anchor; to: Anchor; segments: Segment[] };

type Css = string | CSSStyleSheet;

const ZOOM_MIN = 0.2;
const ZOOM_MAX = 2;
// how many operations can be undone
const HISTORY_LIMIT = 200;
const GRID = 24;
// a table starts to move only after the pointer moved that far, so a click or a double click changes nothing
const DRAG_THRESHOLD = 3;
// straight lines: a point being moved snaps when it is that many pixels of the screen from where one of its
// lines is vertical or horizontal
const SNAP_DISTANCE = 8;
// a table dragged to a border of the viewport: the canvas starts to move when the pointer is that many pixels
// of the screen from the border, the further (also beyond the border) the faster, up to EDGE_SPEED pixels a second
const EDGE_ZONE = 32;
const EDGE_SPEED = 1200;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const cssLength = (value: number | string) => (typeof value === "number" ? `${value}px` : value);

const sheet = (css: string) => {
  const result = new CSSStyleSheet();
  result.replaceSync(css);
  return result;
};

// shared by all instances
let baseSheets: CSSStyleSheet[] | undefined;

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

// the element which was really pressed, also when the event already left the shadow root
const origin = (e: Event) => e.composedPath()[0];

const isControl = (target: EventTarget | null | undefined) =>
  target instanceof Element && target.closest("input, button, .dbd-handle, .dbd-colors, .dbd-grip") !== null;

export class DbDiagramElement<T extends DiagramTypes = DiagramTypes> extends HTMLElement {
  static observedAttributes = ["variant", "view-padding", "note-max-width", "note-max-height"];

  // ---- the documents. positions undefined: nothing was given and nothing was moved yet, cascade
  private schema: DbSchema | undefined;
  private positionsDoc: DbPositions | undefined;
  private metaDoc: DbMeta = EMPTY_META;
  // what is wrong with what was given, by the name of the property
  private invalid: Record<string, Issue[]> = {};

  // ---- options
  private rowRenderer: RowRenderer<T> | undefined;
  private tableRenderer: TableRenderer<T> | undefined;
  private noteRenderer: NoteRenderer | undefined;
  private customCss: Css | Css[] | undefined;
  generateName: () => string = defaultGenerateName;
  private padding = 24;
  // half of the window of the browser, not of the element: a tooltip is in the top layer, so it is not cut
  // by the element however small that is
  private noteWidth: number | string = "50vw";
  // "none": the height of a note is not limited, it is as tall as its text
  private noteHeight: number | string = "none";

  // ---- state of the UI
  private view: View = { x: 0, y: 0, zoom: 1 };
  // the view was aligned to the tables: done once, when the first valid schema is there
  private fitted = false;
  // the table being dragged, it becomes a part of the positions when it is dropped
  private drag: { name: string; at: Point } | null = null;
  // the relation being drawn
  private link: { from: ColumnRef; to: Point } | null = null;
  // the line being led: its points while one of them is dragged
  private bend: Route | null = null;
  private selected: number | null = null;
  // the column being dragged to another place in its table
  private sort: { table: string; from: number; to: number } | null = null;
  private widths: Record<string, number> = {};
  // tables brought to the front by touching them, the last one is on the top
  private raised: string[] = [];
  private notice: string | null = null;
  // a message which is not an error: where the files were saved
  private info: string | null = null;
  // undo: the states before each operation, the last one is the most recent. redo: the states which were undone
  private history: { undo: Snapshot[]; redo: Snapshot[] } = { undo: [], redo: [] };
  // was the last press of the pointer inside of the element: then the keyboard shortcuts of the history are ours
  private active = false;

  // ---- derived on every render, kept for the handlers
  private resolved: PositionMap = {};
  private routes: Route[] = [];
  private lines: Line[] = [];

  // ---- DOM
  private root: ShadowRoot;
  private dom: ReturnType<DbDiagramElement<T>["build"]>;
  private observer: ResizeObserver;
  private rowsOf = new WeakMap<HTMLElement, HTMLElement>();
  private scheduled = false;
  private cleanup: (() => void)[] = [];

  constructor() {
    super();
    this.root = this.attachShadow({ mode: "open" });
    baseSheets ??= [sheet(popoverStyles), sheet(styles)];
    this.root.adoptedStyleSheets = baseSheets;
    this.dom = this.build();
    bindTooltips(this.root);
    // width of the tables is the only thing taken from the DOM
    this.observer = new ResizeObserver(() => {
      let changed = false;
      for (const el of this.dom.tables.children) {
        const name = (el as HTMLElement).dataset.dbdBox!;
        const width = (el as HTMLElement).offsetWidth;
        if (this.widths[name] !== width) {
          this.widths[name] = width;
          changed = true;
        }
      }
      if (changed) this.update();
    });
  }

  // ================================================================ public interface

  get schemas(): T["schema"] | undefined {
    return this.schema as T["schema"] | undefined;
  }

  set schemas(value: unknown) {
    if (value === this.schema) return;
    const result = validateSchema(value);
    if (result.ok) {
      this.schema = result.value;
      delete this.invalid.schemas;
    } else {
      this.invalid.schemas = result.issues;
    }
    this.update();
  }

  get positions(): T["positions"] | undefined {
    return this.positionsDoc as T["positions"] | undefined;
  }

  // undefined: back to the cascade layout
  set positions(value: unknown) {
    if (value === this.positionsDoc) return;
    delete this.invalid.positions;
    if (value === undefined || value === null) {
      this.positionsDoc = undefined;
    } else {
      const result = validatePositions(value);
      if (result.ok) this.positionsDoc = result.value;
      else this.invalid.positions = result.issues;
    }
    this.update();
  }

  get meta(): T["meta"] {
    return this.metaDoc as T["meta"];
  }

  // undefined: no metadata
  set meta(value: unknown) {
    if (value === this.metaDoc) return;
    delete this.invalid.meta;
    if (value === undefined || value === null) {
      this.metaDoc = EMPTY_META;
    } else {
      const result = validateMeta(value);
      if (result.ok) this.metaDoc = result.value;
      else this.invalid.meta = result.issues;
    }
    this.update();
  }

  get renderRow(): RowRenderer<T> | undefined {
    return this.rowRenderer;
  }

  // undefined: the default one. Changing it draws all rows again, from empty elements
  set renderRow(value: RowRenderer<T> | undefined) {
    if (value === this.rowRenderer) return;
    this.rowRenderer = value;
    this.dom.tables.replaceChildren();
    this.update();
  }

  get renderTable(): TableRenderer<T> | undefined {
    return this.tableRenderer;
  }

  set renderTable(value: TableRenderer<T> | undefined) {
    if (value === this.tableRenderer) return;
    this.tableRenderer = value;
    this.dom.tables.replaceChildren();
    this.update();
  }

  get renderNote(): NoteRenderer | undefined {
    return this.noteRenderer;
  }

  set renderNote(value: NoteRenderer | undefined) {
    this.noteRenderer = value;
  }

  get css(): Css | Css[] | undefined {
    return this.customCss;
  }

  set css(value: Css | Css[] | undefined) {
    this.customCss = value;
    const list = value === undefined ? [] : Array.isArray(value) ? value : [value];
    this.root.adoptedStyleSheets = [...baseSheets!, ...list.map((css) => (typeof css === "string" ? sheet(css) : css))];
  }

  // Kept in the attribute, nowhere else: the css of the variant is selected by it. No attribute, or anything
  // which is not a variant: the default one, "compact"
  get variant(): Variant {
    const value = this.getAttribute("variant") as Variant;
    return VARIANTS.includes(value) ? value : DEFAULT_VARIANT;
  }

  // the default one (undefined and anything which is not a variant too) removes the attribute
  set variant(value: Variant | undefined) {
    if (value && value !== DEFAULT_VARIANT && VARIANTS.includes(value)) this.setAttribute("variant", value);
    else this.removeAttribute("variant");
  }

  // the sizes of the parts of a table and how the lines are drawn: by the variant
  private get metrics(): Metrics {
    return METRICS[this.variant];
  }

  get viewPadding() {
    return this.padding;
  }

  set viewPadding(value: number) {
    this.padding = value;
  }

  get noteMaxWidth() {
    return this.noteWidth;
  }

  set noteMaxWidth(value: number | string) {
    this.noteWidth = value;
    this.update();
  }

  get noteMaxHeight() {
    return this.noteHeight;
  }

  set noteMaxHeight(value: number | string) {
    this.noteHeight = value;
    this.update();
  }

  // listens to one of the three events with the document itself as the argument. Returns the unsubscribe
  on<K extends keyof DiagramEvents<T>>(type: K, handler: (document: DiagramEvents<T>[K]) => void): () => void {
    const listener = (e: Event) => handler((e as CustomEvent<DiagramEvents<T>[K]>).detail);
    this.addEventListener(type, listener);
    return () => this.removeEventListener(type, listener);
  }

  undo() {
    this.travel("undo");
  }

  redo() {
    this.travel("redo");
  }

  // the canvas back to the top left corner of the tables, the zoom stays unless one is given
  fit(zoom = this.view.zoom) {
    const corner = topLeft(this.resolved);
    this.view = { x: this.padding - corner.x * zoom, y: this.padding - corner.y * zoom, zoom };
    this.update();
  }

  save(format: Format) {
    if (!this.schema) return;
    const documents = {
      schema: this.schema,
      positions: this.snapshot().positions,
      meta: pruneMeta(this.schema, this.metaDoc),
    };
    this.info = null;
    saveDocuments(documents, format, this.generateName())
      .then((message) => (this.info = message ?? null))
      .catch((e: unknown) => (this.notice = String(e)))
      .finally(() => this.update());
  }

  /**
   * One operation: what the files have replaces what is here, documents which were not in the files stay.
   * Anything wrong in any of the files: nothing is loaded.
   */
  async load(files: File[]) {
    if (!files.length || !this.schema) return;
    const { documents, errors } = await readFiles(files);
    if (errors.length) {
      this.notice = errors.join("; ");
      return this.update();
    }
    const nextSchema = documents.schema ?? this.schema;
    const nextMeta = documents.meta ? pruneMeta(nextSchema, documents.meta) : this.metaFor(nextSchema);
    if (!this.change(documents.schema ?? null, documents.positions ?? null, nextMeta)) return;
    this.selected = null;
    // the tables can be anywhere now: back to their top left corner
    this.resolved = resolvePositions(nextSchema, this.positionsDoc, this.metrics);
    this.fit();
  }

  // ================================================================ life cycle

  connectedCallback() {
    // Shortcuts of the history. On the document, not on the element: an operation often removes the element
    // which had the focus (a button of a removed table), the next ctrl + Z still has to work.
    const onPointerDown = (e: PointerEvent) => (this.active = e.composedPath().includes(this));
    const onKey = (e: KeyboardEvent) => {
      if (!this.active || !(e.ctrlKey || e.metaKey) || e.altKey) return;
      // text fields have their own undo
      const el = origin(e);
      if (el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      const key = e.key.toLowerCase();
      const direction = key === "z" ? (e.shiftKey ? "redo" : "undo") : key === "y" ? "redo" : null;
      if (!direction) return;
      e.preventDefault();
      this.travel(direction);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKey);
    this.cleanup = [
      () => document.removeEventListener("pointerdown", onPointerDown, true),
      () => document.removeEventListener("keydown", onKey),
      this.dom.dialog.watch(this.root),
    ];
    this.update();
  }

  disconnectedCallback() {
    for (const off of this.cleanup) off();
    this.cleanup = [];
    this.observer.disconnect();
  }

  attributeChangedCallback(name: string, _old: string | null, value: string | null) {
    // read from the attribute on every render
    if (name === "variant") return this.update();
    if (value === null) return;
    const number = Number(value);
    if (name === "view-padding" && Number.isFinite(number)) this.viewPadding = number;
    if (name === "note-max-width") this.noteMaxWidth = Number.isFinite(number) ? number : value;
    if (name === "note-max-height") this.noteMaxHeight = Number.isFinite(number) ? number : value;
  }

  // ================================================================ the documents

  private emit<K extends keyof DiagramEvents<T>>(type: K, document: DbSchema | DbPositions | DbMeta) {
    // what goes out is what T says: every operation keeps what it doesn't know about, `extra` and `data` included
    this.dispatchEvent(new CustomEvent(type, { detail: document, bubbles: true, composed: true }));
  }

  // the positions are a full document also when none were given (cascade): what is seen is what is kept
  private snapshot(): Snapshot {
    if (!this.schema) throw th("no schema");
    return {
      schema: this.schema,
      positions: toPositions(this.schema, this.resolved, this.routes),
      meta: this.metaDoc,
    };
  }

  private commit(schema: DbSchema | null, positions: DbPositions | null, meta: DbMeta | null) {
    if (schema) this.schema = schema;
    if (positions) this.positionsDoc = positions;
    if (meta) this.metaDoc = meta;
    this.update();
    if (schema) this.emit("schemas", schema);
    if (positions) this.emit("positions", positions);
    if (meta) this.emit("meta", meta);
  }

  /**
   * One operation of the user: a new schema, new positions, new metadata or any of them together (null: not
   * changed). Everything what changes the documents goes through here: it refuses a schema which is not valid,
   * remembers the state from before as one step of the history, and fires the events.
   */
  private change(schema: DbSchema | null, positions: DbPositions | null, meta: DbMeta | null = null): boolean {
    if (schema) {
      const result = validateSchema(schema);
      if (!result.ok) {
        this.notice = result.issues.map(formatIssue).join("; ");
        this.update();
        return false;
      }
    }
    this.notice = null;
    this.history = { undo: [...this.history.undo, this.snapshot()].slice(-HISTORY_LIMIT), redo: [] };
    this.commit(schema, positions, meta);
    return true;
  }

  // one step back ("undo") or forward ("redo"): the current state goes to the other stack
  private travel(direction: "undo" | "redo") {
    const stack = this.history[direction];
    if (!stack.length || !this.schema) return;
    const target = stack[stack.length - 1];
    const now = this.snapshot();
    const other = direction === "undo" ? "redo" : "undo";
    this.history = { ...this.history, [direction]: stack.slice(0, -1), [other]: [...this.history[other], now] };
    this.selected = null;
    this.notice = null;
    // only what really differs: undoing a change of the schema doesn't touch the positions
    this.commit(
      same(target.schema, now.schema) ? null : target.schema,
      same(target.positions, now.positions) ? null : target.positions,
      same(target.meta, now.meta) ? null : target.meta,
    );
  }

  private layoutOf(map: PositionMap, of: DbSchema = this.schema!, lines: Route[] = this.routes) {
    return toPositions(of, map, lines);
  }

  // the metadata to keep with a change of the schema: without what is gone, null when nothing changes in it
  private metaFor(next: DbSchema, candidate: DbMeta = this.metaDoc) {
    const pruned = pruneMeta(next, candidate);
    return same(pruned, this.metaDoc) ? null : pruned;
  }

  // the positions without the lines of relations which are gone, null when there is nothing to forget
  private forgetRoutes(next: DbSchema) {
    const gone = this.routes.some((route) => !next.relations.some((r) => findRoute([route], r.from, r.to)));
    return gone ? this.layoutOf(this.resolved, next) : null;
  }

  // ================================================================ the documents as JSON

  // The buttons "Schema", "Positions", "Meta" of the toolbar: the document as it is now, in the dialog of ./json.ts
  private editJson(kind: keyof Snapshot) {
    if (!this.schema) return;
    this.dom.json.open(`${kind[0].toUpperCase()}${kind.slice(1)} as JSON`, this.snapshot()[kind], (value) =>
      this.applyJson(kind, value),
    );
  }

  /**
   * What was typed in that dialog replaces the document, as one operation (one step of undo, the events fired).
   * Returns what is wrong with the value, and then nothing is changed. null: done.
   * As in every other operation the documents stay in step: a schema takes with it the metadata and the lines
   * of what is gone from it, metadata loses what the schema doesn't have.
   */
  private applyJson(kind: keyof Snapshot, value: unknown): string | null {
    const schema = this.schema;
    if (!schema) return "There is no schema";
    const said = (issues: Issue[]) => issues.map(formatIssue).join("; ");

    if (kind === "schema") {
      const result = validateSchema(value);
      if (!result.ok) return said(result.issues);
      if (same(result.value, schema)) return null;
      if (this.change(result.value, this.forgetRoutes(result.value), this.metaFor(result.value))) this.selected = null;
      return null;
    }
    if (kind === "positions") {
      const result = validatePositions(value);
      if (!result.ok) return said(result.issues);
      if (!same(result.value, this.snapshot().positions)) this.change(null, result.value);
      return null;
    }
    const result = validateMeta(value);
    if (!result.ok) return said(result.issues);
    const meta = pruneMeta(schema, result.value);
    if (!same(meta, this.metaDoc)) this.change(null, null, meta);
    return null;
  }

  // ================================================================ operations

  private createTable() {
    const { schema: next, name } = addTable(this.schema!);
    const { view } = this;
    // in the top left corner of what is visible now
    const corner = { x: Math.round((40 - view.x) / view.zoom), y: Math.round((40 - view.y) / view.zoom) };
    this.change(next, this.layoutOf({ ...this.resolved, [name]: corner }, next));
  }

  private rename(from: string, to: string) {
    const next = renameTable(this.schema!, from, to);
    const lines = mapRouteRefs(this.routes, (ref) => (ref.table === from ? { ...ref, table: to } : ref));
    const layout = this.layoutOf({ ...this.resolved, [to]: this.resolved[from] }, next, lines);
    if (!this.change(next, layout, this.metaFor(next, renameTableMeta(this.metaDoc, from, to)))) return;
    this.raised = this.raised.map((n) => (n === from ? to : n));
    this.widths[to] = this.widths[from];
  }

  private deleteTable(name: string) {
    const next = removeTable(this.schema!, name);
    if (this.change(next, this.layoutOf(this.resolved, next), this.metaFor(next))) this.selected = null;
  }

  private changeColumn(table: string, column: string, patch: Partial<Column>) {
    const next = updateColumn(this.schema!, table, column, patch);
    const name = patch.name;
    const renamed = name !== undefined && name !== column;
    // renamed: the lines of its relations and its metadata are kept under the new name
    const is = (ref: ColumnRef) => ref.table === table && ref.column === column;
    const routed = renamed && this.routes.some((route) => is(route.from) || is(route.to));
    const lines = routed ? mapRouteRefs(this.routes, (ref) => (is(ref) ? { ...ref, column: name } : ref)) : null;
    const meta = renamed ? renameColumnMeta(this.metaDoc, table, column, name) : this.metaDoc;
    this.change(next, lines && this.layoutOf(this.resolved, next, lines), this.metaFor(next, meta));
  }

  private deleteColumn(table: string, column: string) {
    const next = removeColumn(this.schema!, table, column);
    if (this.change(next, this.forgetRoutes(next), this.metaFor(next))) this.selected = null;
  }

  private deleteRelation(index: number) {
    const next = removeRelation(this.schema!, index);
    if (this.change(next, this.forgetRoutes(next))) this.selected = null;
  }

  private setPoints(relation: Relation, points: Point[]) {
    const lines = setRoute(this.routes, relation.from, relation.to, points);
    this.change(null, this.layoutOf(this.resolved, this.schema, lines));
  }

  private removePoint(relation: Relation, index: number) {
    const points = findRoute(this.routes, relation.from, relation.to)?.points ?? [];
    this.setPoints(
      relation,
      points.filter((_, j) => j !== index),
    );
  }

  // null removes the note
  private saveNote(table: string, column: string | undefined, note: Note | null) {
    const next = this.metaFor(this.schema!, setNote(this.metaDoc, table, column, note));
    if (next) this.change(null, null, next);
  }

  // data of the application in the metadata of a table (column undefined) or of a column. undefined removes it
  private saveData(table: string, column: string | undefined, data: unknown) {
    const next = this.metaFor(this.schema!, setData(this.metaDoc, table, column, data));
    if (next) this.change(null, null, next);
  }

  private openNote(table: string, column?: string) {
    const subject = column === undefined ? table : `${table}.${column}`;
    this.dom.dialog.open(subject, getNote(this.metaDoc, table, column), (note) => this.saveNote(table, column, note));
  }

  // ================================================================ pointer

  private toWorld(view: View, clientX: number, clientY: number): Point {
    const rect = this.dom.viewport.getBoundingClientRect();
    return { x: (clientX - rect.left - view.x) / view.zoom, y: (clientY - rect.top - view.y) / view.zoom };
  }

  private startPan(e: PointerEvent) {
    if (e.button !== 0 && e.button !== 1) return;
    this.selected = null;
    this.update();
    const start = this.view;
    const sx = e.clientX;
    const sy = e.clientY;
    track(
      (ev) => {
        this.view = { ...this.view, x: start.x + ev.clientX - sx, y: start.y + ev.clientY - sy };
        this.update();
      },
      () => {},
    );
  }

  private startTableDrag(e: PointerEvent, name: string) {
    // the pointer went down on a table: the canvas shouldn't move
    e.stopPropagation();
    this.raised = [...this.raised.filter((n) => n !== name), name];
    this.update();
    if (e.button !== 0 || isControl(e.target)) return;

    const start = this.resolved[name];
    const from = this.view;
    const zoom = from.zoom;
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;
    let pointer: PointerEvent = e;
    let frame = 0;
    let time = 0;

    // the canvas may have moved under the pointer since the table was grabbed (see `follow` below)
    const where = (ev: PointerEvent): Point => ({
      x: Math.round(start.x + (ev.clientX - sx - (this.view.x - from.x)) / zoom),
      y: Math.round(start.y + (ev.clientY - sy - (this.view.y - from.y)) / zoom),
    });

    // how fast the canvas moves along one axis: 0 inside of the viewport, growing in the zone next to a border
    const push = (at: number, low: number, high: number) => {
      const depth = Math.max(low + EDGE_ZONE - at, 0) - Math.max(at - (high - EDGE_ZONE), 0);
      return clamp(depth / EDGE_ZONE, -1, 1) * EDGE_SPEED;
    };

    // the table dragged to a border of the viewport (or beyond it): the viewport moves after the table, also
    // when the pointer stands still, that is why it runs in frames and not in pointermove
    const follow = (now: number) => {
      frame = requestAnimationFrame(follow);
      const seconds = Math.min((now - time) / 1000, 0.1);
      time = now;
      const rect = this.dom.viewport.getBoundingClientRect();
      const dx = push(pointer.clientX, rect.left, rect.right) * seconds;
      const dy = push(pointer.clientY, rect.top, rect.bottom) * seconds;
      if (dx === 0 && dy === 0) return;
      this.view = { ...this.view, x: this.view.x + dx, y: this.view.y + dy };
      this.drag = { name, at: where(pointer) };
      this.update();
    };

    track(
      (ev) => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < DRAG_THRESHOLD) return;
        if (!moved) {
          time = performance.now();
          frame = requestAnimationFrame(follow);
        }
        moved = true;
        pointer = ev;
        this.drag = { name, at: where(ev) };
        this.update();
      },
      (ev) => {
        cancelAnimationFrame(frame);
        this.drag = null;
        if (!moved) return this.update();
        const to = where(ev);
        // the points of the lines follow the table
        const lines = this.shiftLines(this.routes, name, { x: to.x - start.x, y: to.y - start.y });
        this.change(null, this.layoutOf({ ...this.resolved, [name]: to }, this.schema, lines));
      },
    );
  }

  /**
   * The points of the lines after the table `name` was moved by `delta`. Curves stretch (shiftRoutes), straight
   * lines (variant "compact") keep what is vertical vertical and what is horizontal horizontal
   * (shiftRoutesAligned), for which the ends of every line are needed: as they are before the move.
   */
  private shiftLines(routes: Route[], name: string, delta: Point): Route[] {
    const m = this.metrics;
    const schema = this.schema;
    if (!m.straight || !schema) return shiftRoutes(routes, name, delta);
    const end = (ref: ColumnRef) => {
      const table = schema.tables.find((t) => t.name === ref.table);
      const at = this.resolved[ref.table];
      const y = table && at ? columnY(table, at, ref.column, m) : undefined;
      return y === undefined ? undefined : { span: { x: at.x, w: this.widths[ref.table] ?? FALLBACK_W }, y };
    };
    return shiftRoutesAligned(routes, name, delta, (route) => {
      const a = end(route.from);
      const b = end(route.to);
      if (!a || !b) return undefined;
      const [from, to] = sides(a.span, a.y, b.span, b.y, route.points);
      return [tip(from, m), tip(to, m)];
    });
  }

  private startLink(e: PointerEvent, from: ColumnRef) {
    if (e.button !== 0) return;
    e.stopPropagation();
    const view = this.view;
    this.link = { from, to: this.toWorld(view, e.clientX, e.clientY) };
    this.update();
    track(
      (ev) => {
        this.link = { from, to: this.toWorld(view, ev.clientX, ev.clientY) };
        this.update();
      },
      (ev) => {
        this.link = null;
        this.update();
        const row = this.root.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-dbd-column]");
        if (!row) return;
        const to = { table: row.dataset.dbdTable!, column: row.dataset.dbdColumn! };
        if (to.table === from.table && to.column === from.column) return;
        this.change(addRelation(this.schema!, from, to), null);
      },
    );
  }

  /**
   * Follows the pointer with the points `make` builds for where the pointer is, keeps them on release.
   * index: which of these points is the one being moved. With straight lines (variant "compact") it snaps to
   * where the line to one of its neighbours gets vertical or horizontal (snapPoint of ./layout.ts), holding
   * shift moves it freely.
   */
  private dragPoints(e: PointerEvent, relation: Relation, index: number, make: (pointer: Point) => Point[]) {
    const view = this.view;
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;
    const points = (ev: PointerEvent) => {
      const pointer = this.toWorld(view, ev.clientX, ev.clientY);
      const m = this.metrics;
      // the ends of the line as they were drawn the last time: they follow the point being moved
      const line = this.lines.find((l) => l.relation === relation);
      if (!m.straight || ev.shiftKey || !line) return make(pointer);
      const all = make(pointer);
      const neighbours = [all[index - 1] ?? tip(line.from, m), all[index + 1] ?? tip(line.to, m)];
      return make(snapPoint(pointer, neighbours, SNAP_DISTANCE / view.zoom));
    };
    track(
      (ev) => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < DRAG_THRESHOLD) return;
        moved = true;
        this.bend = { from: relation.from, to: relation.to, points: points(ev) };
        this.update();
      },
      (ev) => {
        this.bend = null;
        if (moved) this.setPoints(relation, points(ev));
        else this.update();
      },
    );
  }

  // pressing a line selects it, dragging it adds a point where it was grabbed
  private startLineDrag(e: PointerEvent, i: number) {
    e.stopPropagation();
    this.selected = i;
    this.update();
    const line = this.lines.find((l) => l.i === i);
    if (e.button !== 0 || !line) return;
    const points = findRoute(this.routes, line.relation.from, line.relation.to)?.points ?? [];
    const index = nearestSegment(line.segments, this.toWorld(this.view, e.clientX, e.clientY));
    this.dragPoints(e, line.relation, index, (pointer) => [...points.slice(0, index), pointer, ...points.slice(index)]);
  }

  private startPointDrag(e: PointerEvent, i: number, index: number) {
    e.stopPropagation();
    this.selected = i;
    this.update();
    const relation = this.schema!.relations[i];
    if (!relation) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return this.removePoint(relation, index);
    if (e.button !== 0) return;
    const points = findRoute(this.routes, relation.from, relation.to)?.points ?? [];
    this.dragPoints(e, relation, index, (pointer) => points.map((point, j) => (j === index ? pointer : point)));
  }

  // dragging the grip of a column: it takes the place of the column the pointer is over, on release it stays there
  private startColumnDrag(e: PointerEvent, tableName: string, from: number) {
    if (e.button !== 0) return;
    e.stopPropagation();
    const count = this.schema!.tables.find((t) => t.name === tableName)?.columns.length ?? 0;
    const m = this.metrics;
    const top = this.resolved[tableName].y + m.border + m.headerH;
    const view = this.view;
    const index = (ev: PointerEvent) =>
      clamp(Math.floor((this.toWorld(view, ev.clientX, ev.clientY).y - top) / m.rowH), 0, count - 1);
    this.sort = { table: tableName, from, to: from };
    this.update();
    track(
      (ev) => {
        this.sort = { table: tableName, from, to: index(ev) };
        this.update();
      },
      (ev) => {
        this.sort = null;
        const to = index(ev);
        if (to !== from) this.change(moveColumn(this.schema!, tableName, from, to), null);
        else this.update();
      },
    );
  }

  // wheel: move the canvas, with ctrl/cmd (and pinch on a touchpad): zoom around the pointer
  private onWheel(e: WheelEvent) {
    // over a tooltip (the one of a long note is scrolled): the wheel is its own, not of the canvas
    const target = origin(e);
    if (target instanceof Element && target.closest("[popover]")) return;
    e.preventDefault();
    const rect = this.dom.viewport.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const v = this.view;
    if (e.ctrlKey || e.metaKey) {
      const zoom = clamp(v.zoom * Math.exp(-e.deltaY * 0.01), ZOOM_MIN, ZOOM_MAX);
      const k = zoom / v.zoom;
      this.view = { zoom, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
    } else {
      this.view = { ...v, x: v.x - e.deltaX, y: v.y - e.deltaY };
    }
    this.update();
  }

  private onKeyDown(e: KeyboardEvent) {
    if (origin(e) instanceof HTMLInputElement) return;
    const { selected } = this;
    if (
      (e.key === "Delete" || e.key === "Backspace") &&
      selected !== null &&
      selected < this.schema!.relations.length
    ) {
      e.preventDefault();
      this.deleteRelation(selected);
    }
    if (e.key === "Escape") {
      this.selected = null;
      this.update();
    }
  }

  // ================================================================ DOM: built once

  private build() {
    const button = (label: string, name: Parameters<typeof icon>[0], onClick: () => void, tip?: string) => {
      const el = h("button", { type: "button" }, icon(name), label && h("span", null, label));
      el.addEventListener("click", onClick);
      if (tip) setTip(el, tip);
      return el;
    };

    // a button opening a menu: both in one shadow root, the browser does the rest (popovertarget)
    const menu = (id: string, label: string, name: Parameters<typeof icon>[0], items: HTMLElement[]) => {
      const list = h("ul", { id, class: "dbd-menu top-left", popover: "auto", "data-popover": "" }, ...items);
      // choosing an item closes the menu
      list.addEventListener("click", (e) => {
        if (e.target instanceof Element && e.target.closest("button")) list.hidePopover();
      });
      const opener = h("button", { type: "button", popovertarget: id }, icon(name), h("span", null, label));
      opener.append(icon("chevron"));
      return [opener, list];
    };

    const item = (label: string, small: string, onClick: () => void, warning?: () => string) => {
      const el = h("button", { type: "button" }, label, h("small", null, small));
      if (warning) el.append(h("small", { class: "dbd-menu-warning" }, `⚠ ${warning()}`));
      el.addEventListener("click", onClick);
      return h("li", null, el);
    };

    const file = h("input", { type: "file", hidden: true, "aria-label": "Files to load" });
    file.addEventListener("change", () => void this.load([...(file.files ?? [])]));
    // opens the file picker of the browser, what was picked comes to load()
    const pick = (accept: string, multiple: boolean) => {
      file.accept = accept;
      file.multiple = multiple;
      // so picking the same file again is a change too
      file.value = "";
      file.click();
    };

    const editJson = (kind: keyof Snapshot, label: string, tip: string) => {
      const el = button(label, "edit", () => this.editJson(kind), tip);
      el.setAttribute("data-testid", `dbd-edit-${kind}`);
      return el;
    };

    const undo = button("Undo", "undo", () => this.undo(), TIPS.undo);
    const redo = button("Redo", "redo", () => this.redo(), TIPS.redo);
    const zoom = button("100%", "zoom", () => this.fit(1), TIPS.zoom);

    const toolbar = h(
      "div",
      { class: "dbd-toolbar", part: "toolbar" },
      ...menu("save", "Save", "save", [
        item(
          "Separate JSON files",
          "[name]/schema.json, positions.json, meta.json",
          () => this.save("files"),
          filesWarning,
        ),
        item("Zip archive", "[name].zip with the directory [name]/ in it", () => this.save("zip")),
        item("One combined JSON", "[name].json: { schema, positions, meta }", () => this.save("combined")),
      ]),
      ...menu("load", "Load", "load", [
        item("Separate JSON files…", "any of schema.json, positions.json, meta.json", () =>
          pick(".json,application/json", true),
        ),
        item("Zip archive…", "with these files in it", () => pick(".zip,application/zip", false)),
        item("One combined JSON…", "{ schema, positions, meta }", () => pick(".json,application/json", false)),
      ]),
      file,
      undo,
      redo,
      button("Table", "table", () => this.createTable()),
      // each of the three documents as a JSON to read and to change by hand (./json.ts)
      editJson("schema", "Schema", TIPS.editSchema),
      editJson("positions", "Positions", TIPS.editPositions),
      editJson("meta", "Meta", TIPS.editMeta),
      button("Top left", "corner", () => this.fit(), TIPS.fit),
      zoom,
    );

    const relations = s("svg", { class: "dbd-relations" });
    const controls = h("div", { class: "dbd-layer" });
    const tables = h("div", { class: "dbd-layer" });
    const draft = s("path", { class: "dbd-relation-line dbd-relation-draft" });
    const draftSvg = s("svg", { class: "dbd-relations dbd-relations-top" }, draft);
    const world = h("div", { class: "dbd-world" }, relations, controls, tables, draftSvg);

    const viewport = h("div", { class: "dbd-viewport", tabindex: 0 }, world);
    viewport.addEventListener("pointerdown", (e) => this.startPan(e));
    viewport.addEventListener("keydown", (e) => this.onKeyDown(e));
    // not passive: it has to stop the page from scrolling
    viewport.addEventListener("wheel", (e) => this.onWheel(e), { passive: false });

    const message = h("span");
    const dismiss = h("button", { type: "button", "aria-label": TIPS.dismiss }, icon("close"));
    dismiss.addEventListener("click", () => {
      this.notice = null;
      this.info = null;
      this.update();
    });
    setTip(dismiss, TIPS.dismiss);
    const notice = h("div", { class: "dbd-notice", hidden: true }, message, dismiss);

    const dialog = createNoteDialog();
    const json = createJsonDialog();
    const canvas = h("div", { class: "dbd-canvas" }, viewport, toolbar, notice);
    const invalid = h("div", { class: "dbd-invalid", hidden: true });
    // the tooltips of the texts used in many places, one of each for the whole diagram
    const box = h("div", { class: "dbd" }, canvas, invalid, ...sharedTips(), dialog.element, json.element);
    this.root.append(box);

    return {
      box,
      canvas,
      invalid,
      viewport,
      world,
      relations,
      controls,
      tables,
      draft,
      draftSvg,
      toolbar,
      dialog,
      json,
    };
  }

  // ================================================================ DOM: updated on every change

  // asks for a redraw: many changes in one go are drawn once
  private update() {
    if (this.scheduled) return;
    this.scheduled = true;
    queueMicrotask(() => {
      this.scheduled = false;
      if (this.isConnected) this.render();
    });
  }

  private render() {
    const { dom, schema } = this;
    const problems = Object.entries(this.invalid);
    const broken = problems.length > 0 || !schema;

    dom.canvas.hidden = broken;
    dom.invalid.hidden = !broken || problems.length === 0;
    if (broken) {
      dom.invalid.replaceChildren(
        ...problems.map(([name, issues]) =>
          h(
            "section",
            null,
            h("h2", null, `Invalid ${name}`),
            h("ul", null, ...issues.map((i) => h("li", null, i.path && h("code", null, i.path), ` ${i.message}`))),
          ),
        ),
      );
      return;
    }

    const m = this.metrics;
    this.resolved = resolvePositions(schema, this.positionsDoc, m);
    this.routes = readRoutes(this.positionsDoc);
    if (!this.fitted) {
      this.fitted = true;
      const corner = topLeft(this.resolved);
      this.view = { x: this.padding - corner.x, y: this.padding - corner.y, zoom: 1 };
    }
    const { view } = this;

    dom.box.style.cssText = [
      `--dbd-border: ${m.border}px`,
      `--dbd-header-h: ${m.headerH}px`,
      `--dbd-row-h: ${m.rowH}px`,
      `--dbd-footer-h: ${m.footerH}px`,
      `--dbd-note-max-width: ${cssLength(this.noteWidth)}`,
      `--dbd-note-max-height: ${cssLength(this.noteHeight)}`,
    ].join(";");
    dom.viewport.classList.toggle("dbd-linking", this.link !== null);
    dom.viewport.style.backgroundPosition = `${view.x}px ${view.y}px`;
    dom.viewport.style.backgroundSize = `${GRID * view.zoom}px ${GRID * view.zoom}px`;
    dom.world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`;

    // what is drawn: the schema with the column being dragged already at its new place
    const { sort, drag } = this;
    const drawn = sort ? moveColumn(schema, sort.table, sort.from, sort.to) : schema;
    const byName = new Map(drawn.tables.map((table) => [table.name, table]));
    const at = (name: string): Point => (drag?.name === name ? drag.at : this.resolved[name]);
    const span = (name: string) => ({ x: at(name).x, w: this.widths[name] ?? FALLBACK_W });

    // the lines as they are right now: following the table being dragged, with the line being led on top
    let shown = this.routes;
    if (drag) {
      const start = this.resolved[drag.name];
      shown = this.shiftLines(shown, drag.name, { x: drag.at.x - start.x, y: drag.at.y - start.y });
    }
    if (this.bend) shown = setRoute(shown, this.bend.from, this.bend.to, this.bend.points);

    this.lines = schema.relations.flatMap((relation, i) => {
      const a = byName.get(relation.from.table);
      const b = byName.get(relation.to.table);
      if (!a || !b) return [];
      const ay = columnY(a, at(a.name), relation.from.column, m);
      const by = columnY(b, at(b.name), relation.to.column, m);
      if (ay === undefined || by === undefined) return [];
      const points = findRoute(shown, relation.from, relation.to)?.points ?? [];
      const [from, to] = sides(span(a.name), ay, span(b.name), by, points);
      return [{ relation, i, points, from, to, segments: routeSegments(from, to, points, m) }];
    });

    this.renderRelations();
    this.renderTables(drawn, at);
    this.renderDraft(byName, at, span);
    this.renderToolbar();
  }

  private renderRelations() {
    const { dom, lines, selected, metrics } = this;
    const keys = lines.map((line) => String(line.i));

    const groups = keyed(dom.relations, keys, (key) => {
      const i = Number(key);
      const hit = s("path", { class: "dbd-relation-hit" });
      hit.addEventListener("pointerdown", (e) => this.startLineDrag(e, i));
      // the points of a line are shown while the pointer is over the line
      const controls = () => dom.controls.querySelector(`[data-key="${key}"]`);
      hit.addEventListener("pointerenter", () => controls()?.classList.add("dbd-hot"));
      hit.addEventListener("pointerleave", () => controls()?.classList.remove("dbd-hot"));
      const line = () => s("path", { class: "dbd-relation-line" });
      return s("g", null, line(), line(), line(), hit);
    });

    // What can be pressed on a line. Html, not svg: a tooltip can't be anchored to an svg element
    const boxes = keyed(dom.controls, keys, () => h("div", { class: "dbd-relation-controls" }));

    lines.forEach((line, n) => {
      const { relation, i, points, from, to, segments } = line;
      const isSelected = selected === i;
      const d = segmentsPath(segments);
      const [curve, mark1, mark2, hit] = groups[n].children;
      attr(groups[n], "class", `dbd-relation${isSelected ? " dbd-selected" : ""}`);
      attr(curve, "d", d);
      attr(mark1, "d", endMark(from, relation.kind === "one-to-one" ? "one" : "many", metrics));
      attr(mark2, "d", endMark(to, "one", metrics));
      attr(hit, "d", d);

      const box = boxes[n];
      const waypoints =
        box.querySelector(".dbd-waypoints") ?? box.appendChild(h("div", { class: "dbd-layer dbd-waypoints" }));
      const dots = keyed(
        waypoints,
        points.map((_, j) => String(j)),
        (key) => {
          const j = Number(key);
          const dot = h("span", { class: "dbd-waypoint" });
          dot.addEventListener("pointerdown", (e) => this.startPointDrag(e, i, j));
          dot.addEventListener("dblclick", () => {
            const current = this.schema?.relations[i];
            if (current) this.removePoint(current, j);
          });
          dot.addEventListener("contextmenu", (e) => e.preventDefault());
          setTip(dot, TIPS.point);
          return dot;
        },
      );
      dots.forEach((dot, j) => {
        dot.classList.toggle("dbd-on", isSelected);
        dot.style.left = `${points[j].x}px`;
        dot.style.top = `${points[j].y}px`;
      });

      // name and buttons of the selected line: above it, not on it, the line under them stays free to be grabbed
      let bar = box.querySelector<HTMLElement>(".dbd-relation-bar");
      if (!isSelected || this.bend) {
        bar?.remove();
        return;
      }
      if (!bar) {
        const label = h("span", { class: "dbd-relation-label" });
        setTip(label, TIPS.relation);
        const reset = h(
          "button",
          { type: "button", class: "dbd-relation-button dbd-relation-reset", "aria-label": TIPS.straighten },
          icon("reset"),
        );
        reset.addEventListener("click", () => {
          const current = this.schema?.relations[i];
          if (current) this.setPoints(current, []);
        });
        setTip(reset, TIPS.straighten);
        const remove = h(
          "button",
          { type: "button", class: "dbd-relation-button dbd-relation-remove", "aria-label": TIPS.removeRelation },
          icon("close"),
        );
        remove.addEventListener("click", () => this.deleteRelation(i));
        setTip(remove, TIPS.removeRelation);
        bar = h("div", { class: "dbd-relation-bar" }, label, reset, remove);
        bar.addEventListener("pointerdown", (e) => e.stopPropagation());
        box.append(bar);
      }
      const middle = segmentsMiddle(segments);
      bar.style.left = `${middle.x}px`;
      bar.style.top = `${middle.y - 22}px`;
      const name = relation.name ? `${relation.name}: ` : "";
      text(
        bar.children[0],
        `${name}${relation.from.table}.${relation.from.column} → ${relation.to.table}.${relation.to.column}`,
      );
      (bar.children[1] as HTMLElement).hidden = points.length === 0;
    });
  }

  private renderTables(drawn: DbSchema, at: (name: string) => Point) {
    const { dom, drag, sort } = this;
    const schema = this.schema!;
    const palette = tableColors(schema);
    const renderTable = this.tableRenderer ?? defaultRenderTable;
    const renderRow = this.rowRenderer ?? defaultRenderRow;

    const elements = keyed(
      dom.tables,
      drawn.tables.map((table) => table.name),
      (name) => {
        const el = h("div", { "data-dbd-box": name, part: "table" });
        el.addEventListener("pointerdown", (e) => this.startTableDrag(e, name));
        this.rowsOf.set(el, h("div", { class: "dbd-rows" }));
        this.observer.observe(el);
        return el;
      },
    );

    drawn.tables.forEach((base, n) => {
      const table = base as TableOf<T>;
      const name = table.name;
      const el = elements[n];
      const rows = this.rowsOf.get(el)!;
      const dragging = drag?.name === name;

      attr(el, "class", `dbd-table${dragging ? " dbd-dragging" : ""}`);
      el.style.left = `${at(name).x}px`;
      el.style.top = `${at(name).y}px`;
      el.style.zIndex = String(this.raised.indexOf(name) + 1);

      const columns = table.columns as ColumnOf<T>[];
      const rowElements = keyed(
        rows,
        columns.map((column) => column.name),
        (column) => h("div", { "data-dbd-table": name, "data-dbd-column": column, part: "row" }),
      );
      columns.forEach((column, index) => {
        const sorting = sort?.table === name && sort.to === index;
        attr(rowElements[index], "class", `dbd-row${sorting ? " dbd-sorting" : ""}`);
        const props: RowProps<T> = {
          table,
          column,
          index,
          extra: column.extra,
          note: getNote(this.metaDoc, name, column.name),
          data: getData(this.metaDoc, name, column.name) as RowProps<T>["data"],
          sorting,
          onUpdate: (patch) => this.changeColumn(name, column.name, patch as Partial<Column>),
          onExtra: (extra) => this.changeColumn(name, column.name, { extra }),
          onRemove: () => this.deleteColumn(name, column.name),
          onData: (data) => this.saveData(name, column.name, data),
          onNote: (note) =>
            note === undefined ? this.openNote(name, column.name) : this.saveNote(name, column.name, note),
          onStartLink: (e) => this.startLink(e, { table: name, column: column.name }),
          onStartSort: (e) => this.startColumnDrag(e, name, index),
        };
        renderRow(props, rowElements[index]);
      });

      const props: TableProps<T> = {
        table,
        extra: table.extra,
        note: getNote(this.metaDoc, name),
        data: getData(this.metaDoc, name) as TableProps<T>["data"],
        at: at(name),
        dragging,
        palette,
        rows,
        onRename: (to) => this.rename(name, to),
        onColor: (color) => this.change(setTableColor(schema, name, color), null),
        onExtra: (extra) => this.change(setTableExtra(schema, name, extra), null),
        onRemove: () => this.deleteTable(name),
        onAddColumn: () => this.change(addColumn(schema, name), null),
        onData: (data) => this.saveData(name, undefined, data),
        onNote: (note) => (note === undefined ? this.openNote(name) : this.saveNote(name, undefined, note)),
      };
      renderTable(props, el);
    });
  }

  // the line being drawn leaves the side of the table the pointer is on and ends under the pointer
  private renderDraft(
    byName: Map<string, DbSchema["tables"][number]>,
    at: (name: string) => Point,
    span: (name: string) => { x: number; w: number },
  ) {
    const { link, dom, metrics } = this;
    const table = link && byName.get(link.from.table);
    const y = link && table ? columnY(table, at(link.from.table), link.from.column, metrics) : undefined;
    dom.draftSvg.style.display = y === undefined ? "none" : "";
    if (!link || y === undefined) return;
    const box = span(link.from.table);
    const right = link.to.x >= box.x + box.w / 2;
    const from: Anchor = { x: right ? box.x + box.w : box.x, y, dir: right ? 1 : -1 };
    const dir = right ? -1 : 1;
    const to: Anchor = { x: link.to.x - dir * metrics.stub, y: link.to.y, dir };
    attr(dom.draft, "d", `${endMark(from, "many", metrics)} ${segmentsPath(routeSegments(from, to, [], metrics))}`);
  }

  private renderToolbar() {
    const { dom } = this;
    // save, menu, load, menu, file, then: undo, redo, table, the three documents as JSON, fit, zoom (the last)
    const buttons = [...dom.toolbar.querySelectorAll<HTMLButtonElement>(":scope > button")];
    const [, , undo, redo] = buttons;
    const zoom = buttons[buttons.length - 1];
    undo.disabled = this.history.undo.length === 0;
    redo.disabled = this.history.redo.length === 0;
    text(zoom.querySelector("span")!, `${Math.round(this.view.zoom * 100)}%`);

    const message = this.notice ?? this.info;
    const notice = dom.canvas.querySelector<HTMLElement>(".dbd-notice")!;
    notice.hidden = message === null;
    notice.classList.toggle("dbd-info", this.notice === null);
    notice.setAttribute("role", this.notice === null ? "status" : "alert");
    text(notice.children[0], message ?? "");
  }
}
