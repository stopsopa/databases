/**
 * Geometry of <DbDiagram />: pure functions, no React and no DOM.
 *
 *   - resolvePositions(): where every table is. Takes what DbPositions says and lays out the tables which
 *     are not mentioned there in a cascade (each one step right and down from the previous one, so the header
 *     of every table, which is the handle to drag it, stays uncovered).
 *   - topLeft(): top left corner of the rectangle containing all tables, the point the canvas is aligned to
 *     after loading.
 *   - relationPath(): the line between two columns.
 *
 * Heights of the parts of a table are constants shared with the css (DbDiagram.tsx passes them as css
 * variables), thanks to that the vertical position of a column is known without measuring the DOM.
 * Only the width of a table is measured.
 */

import type { DbPositions, DbSchema, Point, Table } from "./schema.ts";

export const BORDER = 1;
export const HEADER_H = 34;
export const ROW_H = 26;
export const FOOTER_H = 24;

// used until the real width of a table is measured
export const FALLBACK_W = 220;

// one step of the cascade: exactly the header, so it is fully visible above the next table
const CASCADE_STEP = HEADER_H;
// after that many tables the cascade starts again from the top, shifted right
const CASCADE_ROWS = 8;
const CASCADE_COLUMN_W = 380;
const CASCADE_GAP = 48;

export type PositionMap = Record<string, Point>;

export const tableHeight = (table: Table) => BORDER * 2 + HEADER_H + table.columns.length * ROW_H + FOOTER_H;

export function resolvePositions(schema: DbSchema, positions?: DbPositions): PositionMap {
  const map: PositionMap = {};
  const missing: Table[] = [];

  // start of the cascade: the origin, or below everything what has its position, aligned to its left edge
  let left = Infinity;
  let bottom = -Infinity;

  for (const table of schema.tables) {
    const point = positions && Object.hasOwn(positions.tables, table.name) ? positions.tables[table.name] : undefined;
    if (!point) {
      missing.push(table);
      continue;
    }
    map[table.name] = { x: point.x, y: point.y };
    left = Math.min(left, point.x);
    bottom = Math.max(bottom, point.y + tableHeight(table));
  }

  const start = Number.isFinite(left) ? { x: left, y: bottom + CASCADE_GAP } : { x: 0, y: 0 };

  missing.forEach((table, i) => {
    const step = (i % CASCADE_ROWS) * CASCADE_STEP;
    map[table.name] = {
      x: start.x + Math.floor(i / CASCADE_ROWS) * CASCADE_COLUMN_W + step,
      y: start.y + step,
    };
  });

  return map;
}

export function topLeft(map: PositionMap): Point {
  const points = Object.values(map);
  if (!points.length) return { x: 0, y: 0 };
  return {
    x: Math.min(...points.map((p) => p.x)),
    y: Math.min(...points.map((p) => p.y)),
  };
}

/**
 * The document to emit: all tables of the schema, in the order of the schema, rounded to full pixels.
 */
export function toPositions(schema: DbSchema, map: PositionMap): DbPositions {
  const tables: PositionMap = {};
  for (const table of schema.tables) {
    const point = map[table.name];
    if (point) tables[table.name] = { x: Math.round(point.x), y: Math.round(point.y) };
  }
  return { version: 1, tables };
}

// vertical middle of the row of a column, undefined when the table doesn't have such column
export function columnY(table: Table, at: Point, column: string): number | undefined {
  const index = table.columns.findIndex((c) => c.name === column);
  if (index < 0) return undefined;
  return at.y + BORDER + HEADER_H + index * ROW_H + ROW_H / 2;
}

// horizontal extent of a table
export type Span = { x: number; w: number };

// end of a line: the point on the edge of a table and the direction pointing away from the table (-1 left, 1 right)
export type Anchor = Point & { dir: 1 | -1 };

/**
 * Picks the sides of both tables the line should leave from: the sides facing each other when there is
 * a gap between the tables, otherwise both right sides (the line makes a loop, also for a table related to itself).
 */
export function anchors(a: Span, ay: number, b: Span, by: number): [Anchor, Anchor] {
  const margin = 24;
  if (a.x + a.w + margin <= b.x) {
    return [
      { x: a.x + a.w, y: ay, dir: 1 },
      { x: b.x, y: by, dir: -1 },
    ];
  }
  if (b.x + b.w + margin <= a.x) {
    return [
      { x: a.x, y: ay, dir: -1 },
      { x: b.x + b.w, y: by, dir: 1 },
    ];
  }
  return [
    { x: a.x + a.w, y: ay, dir: 1 },
    { x: b.x + b.w, y: by, dir: 1 },
  ];
}

// svg path (cubic bezier) leaving both anchors horizontally
export function relationPath(from: Anchor, to: Anchor): string {
  const reach = Math.max(40, Math.abs(to.x - from.x) / 2);
  return [
    `M ${from.x} ${from.y}`,
    `C ${from.x + from.dir * reach} ${from.y},`,
    `${to.x + to.dir * reach} ${to.y},`,
    `${to.x} ${to.y}`,
  ].join(" ");
}

// the point in the middle (t = 0.5) of the path above
export function relationMiddle(from: Anchor, to: Anchor): Point {
  const reach = Math.max(40, Math.abs(to.x - from.x) / 2);
  const c1 = from.x + from.dir * reach;
  const c2 = to.x + to.dir * reach;
  return {
    x: (from.x + 3 * c1 + 3 * c2 + to.x) / 8,
    y: (from.y + to.y) / 2,
  };
}
