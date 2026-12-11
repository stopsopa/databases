/**
 * <DbDiagram /> - diagram of a relational database (tables + relations between columns) on an infinite canvas,
 * in the fashion of the designer of phpMyAdmin. Fully driven by two JSON documents (spec: ./schema.ts):
 *
 *   <DbDiagram
 *     schema={schema}                      // DbSchema: tables, columns, relations (required)
 *     positions={positions}                // DbPositions: top left corner of each table (optional)
 *     onSchemaChange={(next) => ...}       // new DbSchema after every change of the structure made in the UI
 *     onPositionsChange={(next) => ...}    // positions of ALL tables, after a table was dropped
 *   />
 *
 * Both props take what JSON.parse() returned, the component validates them itself and renders the list of
 * problems instead of the diagram when they are not valid.
 *
 * How the data flows:
 *   - schema is controlled: the component never keeps its own copy, a change in the UI is only emitted through
 *     onSchemaChange and becomes visible when the parent passes it back. What is emitted is always valid,
 *     a change which would break the schema (duplicated name...) is refused with a message.
 *   - positions: controlled when given. When the prop is undefined the component remembers the positions
 *     itself, starting from the cascade layout (see ./layout.ts). Tables missing in the given positions
 *     are laid out in a cascade too.
 *   - onPositionsChange fires when a table was dropped after dragging, and also when a table was added,
 *     renamed or removed (the list of tables changed, so the list of positions did too).
 *
 * View: on mount the canvas is aligned so the top left corner of the rectangle containing all tables lands in the
 * top left corner of the component (viewPadding pixels away from the edges). Later changes of props don't move
 * the view: to load a different diagram give the component a new `key`.
 *
 * In the UI: drag a header to move a table, drag the background (or scroll) to move the canvas, ctrl/cmd + scroll
 * to zoom, double click a name or a type to edit it, drag the dot on the right of a column onto another column to
 * create a relation (from: the column with the foreign key, to: the referenced one), click a line to select it and
 * press Delete to remove it.
 *
 * The component fills its parent, which has to have a size.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { addColumn, addRelation, addTable, removeColumn, removeRelation, removeTable } from "./edit.ts";
import { renameTable, updateColumn } from "./edit.ts";
import { anchors, columnY, relationMiddle, relationPath, resolvePositions, toPositions, topLeft } from "./layout.ts";
import { BORDER, FALLBACK_W, FOOTER_H, HEADER_H, ROW_H } from "./layout.ts";
import type { Anchor, PositionMap } from "./layout.ts";
import { formatIssue, validatePositions, validateSchema } from "./schema.ts";
import type { Column, ColumnRef, DbPositions, DbSchema, Issue, Point, Relation, Table } from "./schema.ts";
import "./DbDiagram.css";

export type DbDiagramProps = {
  // parsed JSON of the structure, see DbSchema in ./schema.ts
  schema: unknown;
  // parsed JSON of the positions, see DbPositions in ./schema.ts. undefined: cascade layout
  positions?: unknown;
  onSchemaChange?: (schema: DbSchema) => void;
  onPositionsChange?: (positions: DbPositions) => void;
  // default: 24. Distance in pixels between the top left corner of the tables and of the component after mount
  viewPadding?: number;
  className?: string;
};

type View = { x: number; y: number; zoom: number };

const ZOOM_MIN = 0.2;
const ZOOM_MAX = 2;
const GRID = 24;
// a table starts to move only after the pointer moved that far, so a click or a double click doesn't emit anything
const DRAG_THRESHOLD = 3;

const SIZES = {
  "--dbd-border": `${BORDER}px`,
  "--dbd-header-h": `${HEADER_H}px`,
  "--dbd-row-h": `${ROW_H}px`,
  "--dbd-footer-h": `${FOOTER_H}px`,
} as CSSProperties;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const fit = (map: PositionMap, padding: number, zoom = 1): View => {
  const corner = topLeft(map);
  return { x: padding - corner.x * zoom, y: padding - corner.y * zoom, zoom };
};

const isControl = (target: EventTarget | null) =>
  target instanceof Element && target.closest("input, button, .dbd-handle") !== null;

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
  const { schema, positions, className } = props;

  const checkedSchema = useMemo(() => validateSchema(schema), [schema]);
  const checkedPositions = useMemo(
    () => (positions === undefined ? undefined : validatePositions(positions)),
    [positions],
  );

  const cls = `dbd${className ? ` ${className}` : ""}`;

  if (!checkedSchema.ok || (checkedPositions && !checkedPositions.ok)) {
    return (
      <div className={cls}>
        <div className="dbd-invalid">
          {!checkedSchema.ok && <Issues title="Invalid schema" issues={checkedSchema.issues} />}
          {checkedPositions && !checkedPositions.ok && (
            <Issues title="Invalid positions" issues={checkedPositions.issues} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={cls} style={SIZES}>
      <Canvas
        schema={checkedSchema.value}
        positions={checkedPositions?.value}
        onSchemaChange={props.onSchemaChange}
        onPositionsChange={props.onPositionsChange}
        viewPadding={props.viewPadding ?? 24}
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
  onSchemaChange: DbDiagramProps["onSchemaChange"];
  onPositionsChange: DbDiagramProps["onPositionsChange"];
  viewPadding: number;
};

function Canvas({ schema, positions, onSchemaChange, onPositionsChange, viewPadding }: CanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null);

  // used only when the positions are not given through the prop
  const [local, setLocal] = useState<DbPositions>();
  const resolved = useMemo(() => resolvePositions(schema, positions ?? local), [schema, positions, local]);

  const [view, setView] = useState<View>(() => fit(resolved, viewPadding));
  // the table being dragged, it becomes a part of the positions when it is dropped
  const [drag, setDrag] = useState<{ name: string; at: Point } | null>(null);
  // the relation being drawn
  const [link, setLink] = useState<{ from: ColumnRef; to: Point } | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [widths, setWidths] = useState<Record<string, number>>({});
  // tables brought to the front by touching them, the last one is on the top
  const [raised, setRaised] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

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

  const emitSchema = (next: DbSchema) => {
    const result = validateSchema(next);
    if (!result.ok) {
      setNotice(result.issues.map(formatIssue).join("; "));
      return false;
    }
    setNotice(null);
    onSchemaChange?.(next);
    return true;
  };

  const emitPositions = (map: PositionMap, of: DbSchema = schema) => {
    const next = toPositions(of, map);
    setLocal(next);
    onPositionsChange?.(next);
  };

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
        if (moved) emitPositions({ ...resolved, [name]: where(ev) });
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
        emitSchema(addRelation(schema, from, to));
      },
    );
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
    if (emitSchema(next)) emitPositions({ ...resolved, [name]: corner }, next);
  };

  const rename = (from: string, to: string) => {
    const next = renameTable(schema, from, to);
    if (!emitSchema(next)) return;
    setRaised((list) => list.map((n) => (n === from ? to : n)));
    emitPositions({ ...resolved, [to]: resolved[from] }, next);
  };

  const deleteTable = (name: string) => {
    const next = removeTable(schema, name);
    if (!emitSchema(next)) return;
    setSelected(null);
    emitPositions(resolved, next);
  };

  const deleteColumn = (table: string, column: string) => {
    if (emitSchema(removeColumn(schema, table, column))) setSelected(null);
  };

  const deleteRelation = (index: number) => {
    if (emitSchema(removeRelation(schema, index))) setSelected(null);
  };

  // ---- render

  const byName = new Map(schema.tables.map((table) => [table.name, table]));

  const ends = (relation: Relation): [Anchor, Anchor] | undefined => {
    const a = byName.get(relation.from.table);
    const b = byName.get(relation.to.table);
    if (!a || !b) return undefined;
    const ay = columnY(a, at(a.name), relation.from.column);
    const by = columnY(b, at(b.name), relation.to.column);
    if (ay === undefined || by === undefined) return undefined;
    return anchors(span(a.name), ay, span(b.name), by);
  };

  // the line being drawn leaves the side of the table the pointer is on
  const linkPath = () => {
    if (!link) return undefined;
    const table = byName.get(link.from.table);
    const y = table && columnY(table, at(link.from.table), link.from.column);
    if (y === undefined) return undefined;
    const s = span(link.from.table);
    const right = link.to.x >= s.x + s.w / 2;
    const from: Anchor = { x: right ? s.x + s.w : s.x, y, dir: right ? 1 : -1 };
    return relationPath(from, { ...link.to, dir: right ? -1 : 1 });
  };

  const linking = linkPath();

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
            {schema.relations.map((relation, i) => {
              const pair = ends(relation);
              if (!pair) return null;
              const [from, to] = pair;
              const d = relationPath(from, to);
              const middle = relationMiddle(from, to);
              const isSelected = selected === i;
              return (
                <g key={i} className={`dbd-relation${isSelected ? " dbd-selected" : ""}`}>
                  <title>
                    {`${relation.name ? `${relation.name}: ` : ""}${relation.from.table}.${relation.from.column} → ${relation.to.table}.${relation.to.column}`}
                  </title>
                  <path className="dbd-relation-line" d={d} />
                  <path
                    className="dbd-relation-line"
                    d={endMark(from, relation.kind === "one-to-one" ? "one" : "many")}
                  />
                  <path className="dbd-relation-line" d={endMark(to, "one")} />
                  <path
                    className="dbd-relation-hit"
                    d={d}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelected(i);
                    }}
                  />
                  {isSelected && (
                    <g
                      className="dbd-relation-remove"
                      transform={`translate(${middle.x} ${middle.y})`}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => deleteRelation(i)}
                    >
                      <title>Remove the relation (Delete)</title>
                      <circle r="9" />
                      <path d="M -3.5 -3.5 L 3.5 3.5 M 3.5 -3.5 L -3.5 3.5" />
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {schema.tables.map((table) => (
            <TableBox
              key={table.name}
              table={table}
              at={at(table.name)}
              zIndex={raised.indexOf(table.name) + 1}
              dragging={drag?.name === table.name}
              onPointerDown={(e) => startTableDrag(e, table.name)}
              onRename={(name) => rename(table.name, name)}
              onRemove={() => deleteTable(table.name)}
              onAddColumn={() => emitSchema(addColumn(schema, table.name))}
              onUpdateColumn={(column, patch) => emitSchema(updateColumn(schema, table.name, column, patch))}
              onRemoveColumn={(column) => deleteColumn(table.name, column)}
              onStartLink={(e, column) => startLink(e, { table: table.name, column })}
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
        <button type="button" onClick={createTable}>
          + Table
        </button>
        <button
          type="button"
          title="Align the canvas to the top left corner of all tables"
          onClick={() => setView((v) => fit(resolved, viewPadding, v.zoom))}
        >
          ↖ Top left
        </button>
        <button type="button" title="Reset the zoom" onClick={() => setView(fit(resolved, viewPadding, 1))}>
          {Math.round(view.zoom * 100)}%
        </button>
      </div>

      {notice && (
        <div className="dbd-notice" role="alert">
          <span>{notice}</span>
          <button type="button" title="Dismiss" onClick={() => setNotice(null)}>
            ×
          </button>
        </div>
      )}
    </>
  );
}

/**
 * The marks at the ends of a relation: a crow's foot on the side of "many", a bar on the side of "one".
 */
function endMark(anchor: Anchor, kind: "one" | "many"): string {
  const { x, y, dir } = anchor;
  if (kind === "one") return `M ${x + dir * 9} ${y - 6} L ${x + dir * 9} ${y + 6}`;
  const tip = x + dir * 12;
  return `M ${tip} ${y} L ${x} ${y - 6} M ${tip} ${y} L ${x} ${y + 6}`;
}

type TableBoxProps = {
  table: Table;
  at: Point;
  zIndex: number;
  dragging: boolean;
  onPointerDown: (e: ReactPointerEvent) => void;
  onRename: (name: string) => void;
  onRemove: () => void;
  onAddColumn: () => void;
  onUpdateColumn: (column: string, patch: Partial<Column>) => void;
  onRemoveColumn: (column: string) => void;
  onStartLink: (e: ReactPointerEvent, column: string) => void;
};

function TableBox(props: TableBoxProps) {
  const { table, at, zIndex, dragging } = props;

  const style = { left: at.x, top: at.y, zIndex, "--dbd-table-color": table.color } as CSSProperties;

  return (
    <div
      data-dbd-box={table.name}
      className={`dbd-table${dragging ? " dbd-dragging" : ""}`}
      style={style}
      onPointerDown={props.onPointerDown}
    >
      <div className="dbd-header" title={table.comment}>
        <Editable className="dbd-table-name" value={table.name} onCommit={props.onRename} />
        <button type="button" className="dbd-icon" title="Remove the table" onClick={props.onRemove}>
          ×
        </button>
      </div>

      {table.columns.map((column) => (
        <div
          key={column.name}
          className="dbd-row"
          data-dbd-table={table.name}
          data-dbd-column={column.name}
          title={column.comment}
        >
          <button
            type="button"
            className={`dbd-flag${column.primaryKey ? " dbd-on" : ""}`}
            title="Primary key"
            onClick={() => props.onUpdateColumn(column.name, { primaryKey: column.primaryKey ? undefined : true })}
          >
            PK
          </button>
          <Editable
            className="dbd-column-name"
            value={column.name}
            onCommit={(name) => props.onUpdateColumn(column.name, { name })}
          />
          <Editable
            className="dbd-column-type"
            value={column.type}
            onCommit={(type) => props.onUpdateColumn(column.name, { type })}
          />
          <button
            type="button"
            className={`dbd-flag${column.nullable ? " dbd-on" : ""}`}
            title={column.nullable ? "Nullable" : "NOT NULL"}
            onClick={() => props.onUpdateColumn(column.name, { nullable: column.nullable ? undefined : true })}
          >
            N
          </button>
          <button
            type="button"
            className="dbd-icon"
            title="Remove the column"
            onClick={() => props.onRemoveColumn(column.name)}
          >
            ×
          </button>
          <span
            className="dbd-handle"
            title="Drag onto the column this one references"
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
 * Text which turns into an input on double click. Enter or leaving the input commits, Escape cancels.
 * Empty and unchanged values are not committed.
 */
function Editable({ value, className, onCommit }: { value: string; className: string; onCommit: (v: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  // closing by Enter or Escape unmounts the input, which in some browsers fires blur: only the first call counts
  const closed = useRef(false);

  if (draft === null) {
    const open = () => {
      closed.current = false;
      setDraft(value);
    };
    return (
      <span className={className} title="Double click to edit" onDoubleClick={open}>
        {value}
      </span>
    );
  }

  const close = (commit: boolean) => {
    if (closed.current) return;
    closed.current = true;
    const next = draft.trim();
    setDraft(null);
    if (commit && next && next !== value) onCommit(next);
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
