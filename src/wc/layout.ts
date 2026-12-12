/**
 * Geometry of <db-diagram>: pure functions, no DOM.
 *
 *   - resolvePositions(): where every table is. Takes what DbPositions says and lays out the tables which
 *     are not mentioned there in a cascade (each one step right and down from the previous one, so the header
 *     of every table, which is the handle to drag it, stays uncovered).
 *   - topLeft(): top left corner of the rectangle containing all tables, the point the canvas is aligned to
 *     after loading.
 *   - routes: the points the line of a relation was led through by hand. In DbPositions they are kept in
 *     `bezier` of the table holding the foreign key, here they are a flat list (readRoutes() / toPositions()).
 *     shiftRoutes() is what makes them follow a table being moved.
 *   - sides(), routeSegments()...: the line of a relation. From each column a straight stub (Metrics.stub pixels)
 *     sticks out of the table, the curve runs between the ends of the two stubs through the points of the route.
 *
 * Heights of the parts of a table are numbers shared with the css (db-diagram.ts passes them as css
 * variables), thanks to that the vertical position of a column is known without measuring the DOM.
 * Only the width of a table is measured. The numbers depend on the variant of the diagram (METRICS below):
 * every function which needs them takes them as its last argument, the ones of the default variant when not given.
 */

import type { ColumnRef, DbPositions, DbSchema, Point, Table, TablePosition } from "./schema.ts";

/**
 * The variants of the diagram, the property / attribute `variant` of the element:
 *   "compact"       the default one, in the fashion of the designer of phpMyAdmin: everything small and close,
 *                   to fit many tables in the room there is, relations drawn as straight lines
 *   "comfortable"   the alternative: bigger tables with a footer and all controls inside, relations drawn as
 *                   curves
 * The look of each: db-diagram.css.
 */
export const VARIANTS = ["compact", "comfortable"] as const;

export const DEFAULT_VARIANT: Variant = "compact";

export type Variant = (typeof VARIANTS)[number];

// the numbers of one variant: sizes in pixels, shared with the css, and how the lines are drawn
export type Metrics = {
  border: number;
  headerH: number;
  rowH: number;
  // 0: the table has no footer, "+ column" shows under it while the table is hovered
  footerH: number;
  // length of the straight piece of line sticking out of a table, the line between two tables starts where it
  // ends. On the "many" side it is the length of the crow's foot
  stub: number;
  // half of the height of what is drawn at the end of a line (the crow's foot, the bar)
  spread: number;
  // true: straight lines between the points of a relation, false: curves
  straight: boolean;
};

export const METRICS: Record<Variant, Metrics> = {
  compact: { border: 1, headerH: 22, rowH: 19, footerH: 0, stub: 10, spread: 4, straight: true },
  comfortable: { border: 1, headerH: 34, rowH: 26, footerH: 24, stub: 16, spread: 6, straight: false },
};

const DEFAULT = METRICS[DEFAULT_VARIANT];

// used until the real width of a table is measured
export const FALLBACK_W = 220;

// one step of the cascade is exactly the header, so it is fully visible above the next table
// after that many tables the cascade starts again from the top, shifted right
const CASCADE_ROWS = 8;
const CASCADE_COLUMN_W = 380;
const CASCADE_GAP = 48;

export type PositionMap = Record<string, Point>;

export const tableHeight = (table: Table, m: Metrics = DEFAULT) =>
  m.border * 2 + m.headerH + table.columns.length * m.rowH + m.footerH;

export function resolvePositions(schema: DbSchema, positions?: DbPositions, m: Metrics = DEFAULT): PositionMap {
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
    bottom = Math.max(bottom, point.y + tableHeight(table, m));
  }

  const start = Number.isFinite(left) ? { x: left, y: bottom + CASCADE_GAP } : { x: 0, y: 0 };

  missing.forEach((table, i) => {
    const step = (i % CASCADE_ROWS) * m.headerH;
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
 * The line of one relation led by hand: the points it goes through on its way from `from` to `to`.
 */
export type Route = { from: ColumnRef; to: ColumnRef; points: Point[] };

const sameRef = (a: ColumnRef, b: ColumnRef) => a.table === b.table && a.column === b.column;

export const findRoute = (routes: Route[], from: ColumnRef, to: ColumnRef) =>
  routes.find((route) => sameRef(route.from, from) && sameRef(route.to, to));

// the list with the points of one relation replaced, no points: the relation has no route anymore
export function setRoute(routes: Route[], from: ColumnRef, to: ColumnRef, points: Point[]): Route[] {
  const rest = routes.filter((route) => !(sameRef(route.from, from) && sameRef(route.to, to)));
  return points.length ? [...rest, { from, to, points }] : rest;
}

export function readRoutes(positions?: DbPositions): Route[] {
  const routes: Route[] = [];
  for (const [table, position] of Object.entries(positions?.tables ?? {})) {
    for (const bezier of position.bezier ?? []) {
      routes.push({ from: { table, column: bezier.column }, to: bezier.to, points: bezier.points });
    }
  }
  return routes;
}

// for renaming of tables and columns
export const mapRouteRefs = (routes: Route[], fn: (ref: ColumnRef) => ColumnRef): Route[] =>
  routes.map((route) => ({ ...route, from: fn(route.from), to: fn(route.to) }));

/**
 * The routes after a table was moved by `delta`: the points follow it. A point follows the more the closer
 * (in the order of points) it is to the moved table: the one next to it moves almost as much as the table,
 * the one next to the other table almost stays. So the shape of the line stretches instead of breaking.
 * Lines of a table related to itself move with it entirely.
 */
export function shiftRoutes(routes: Route[], table: string, delta: Point): Route[] {
  if (!delta.x && !delta.y) return routes;
  return routes.map((route) => {
    const from = route.from.table === table;
    const to = route.to.table === table;
    if (!from && !to) return route;
    const n = route.points.length;
    return {
      ...route,
      points: route.points.map((point, i) => {
        const towardsTo = (i + 1) / (n + 1);
        const weight = (from ? 1 - towardsTo : 0) + (to ? towardsTo : 0);
        return { x: point.x + delta.x * weight, y: point.y + delta.y * weight };
      }),
    };
  });
}

// two points this close on an axis are on one vertical / horizontal line (points are kept in full pixels,
// the end of a stub can be half a pixel off)
const ALIGNED = 1;

/**
 * shiftRoutes() for straight lines: the points follow the moved table so, that a line which is vertical stays
 * vertical and one which is horizontal stays horizontal. The other lines get longer, shorter or turn.
 *
 * ends(route): where the line starts and ends before the move (the ends of its two stubs), undefined: not
 * known, the route is left as it is.
 *
 * How: the line is a chain of knots, [start, ...points, end], and the end at the moved table moves by `delta`.
 * The two axes are solved separately. On the x axis knots joined by vertical lines have to keep one x, so they
 * form a group moving together (on the y axis: joined by horizontal lines). A group
 *   - holding the moved end follows it entirely,
 *   - holding the other end stays,
 *   - holding none moves by a part of delta, the bigger the closer it is to the moved table (what shiftRoutes()
 *     does with every point), the same for the whole group,
 *   - holding both (a straight vertical line moved sideways): nothing can keep it, each knot moves by its own
 *     part and the line stays straight.
 */
export function shiftRoutesAligned(
  routes: Route[],
  table: string,
  delta: Point,
  ends: (route: Route) => [Point, Point] | undefined,
): Route[] {
  if (!delta.x && !delta.y) return routes;
  return routes.map((route) => {
    const from = route.from.table === table;
    const to = route.to.table === table;
    const tips = from || to ? ends(route) : undefined;
    if (!tips) return route;
    // a table related to itself: the whole line moves with it
    if (from && to) {
      return { ...route, points: route.points.map((point) => ({ x: point.x + delta.x, y: point.y + delta.y })) };
    }
    const knots = [tips[0], ...route.points, tips[1]];
    const last = knots.length - 1;
    // how much of delta a knot takes when nothing holds it: 1 at the moved table, 0 at the other one
    const weight = (i: number) => (from ? 1 - i / last : i / last);

    const solve = (axis: "x" | "y"): number[] => {
      const moves: number[] = [];
      for (let start = 0; start <= last;) {
        let end = start;
        while (end < last && Math.abs(knots[end][axis] - knots[end + 1][axis]) <= ALIGNED) end += 1;
        const moved = from ? start === 0 : end === last;
        const fixed = from ? end === last : start === 0;
        let sum = 0;
        for (let i = start; i <= end; i += 1) sum += weight(i);
        for (let i = start; i <= end; i += 1) {
          const part = moved && fixed ? weight(i) : moved ? 1 : fixed ? 0 : sum / (end - start + 1);
          moves[i] = part * delta[axis];
        }
        start = end + 1;
      }
      return moves;
    };

    const dx = solve("x");
    const dy = solve("y");
    return { ...route, points: route.points.map((point, i) => ({ x: point.x + dx[i + 1], y: point.y + dy[i + 1] })) };
  });
}

const round = (point: Point): Point => ({ x: Math.round(point.x), y: Math.round(point.y) });

/**
 * The document to emit: all tables of the schema, in the order of the schema, rounded to full pixels.
 * Only routes of relations existing in the schema are kept.
 */
export function toPositions(schema: DbSchema, map: PositionMap, routes: Route[] = []): DbPositions {
  const tables: Record<string, TablePosition> = {};
  for (const table of schema.tables) {
    const point = map[table.name];
    if (point) tables[table.name] = round(point);
  }
  for (const relation of schema.relations) {
    const route = findRoute(routes, relation.from, relation.to);
    const position = tables[relation.from.table];
    if (!route?.points.length || !position) continue;
    position.bezier = [
      ...(position.bezier ?? []),
      { column: relation.from.column, to: relation.to, points: route.points.map(round) },
    ];
  }
  return { version: 1, tables };
}

// vertical middle of the row of a column, undefined when the table doesn't have such column
export function columnY(table: Table, at: Point, column: string, m: Metrics = DEFAULT): number | undefined {
  const index = table.columns.findIndex((c) => c.name === column);
  if (index < 0) return undefined;
  return at.y + m.border + m.headerH + index * m.rowH + m.rowH / 2;
}

// ---- lines

// horizontal extent of a table
export type Span = { x: number; w: number };

// end of a line: the point on the edge of a table and the direction pointing away from the table (-1 left, 1 right)
export type Anchor = Point & { dir: 1 | -1 };

// one cubic bezier: start, two control points, end
export type Segment = [Point, Point, Point, Point];

const anchor = (span: Span, y: number, right: boolean): Anchor => ({
  x: right ? span.x + span.w : span.x,
  y,
  dir: right ? 1 : -1,
});

// the end of the stub: where the curve starts
export const tip = (a: Anchor, m: Metrics = DEFAULT): Point => ({ x: a.x + a.dir * m.stub, y: a.y });

/**
 * Picks the sides of both tables the line should leave from.
 *   - line led by hand: each table uses the side its nearest point of the route is on.
 *   - curves: the sides facing each other when there is a room for both stubs between the tables,
 *     else both right sides (the line makes a loop, also for a table related to itself).
 *   - straight lines: the way the designer of phpMyAdmin does it, the pair of sides horizontally closest to
 *     each other, of the four there are. So a line goes over to the other side of a table as soon as that is
 *     the shorter way: when the tables are shifted by half of their width, not only when one is entirely
 *     beside the other. Equally close: the sides facing each other first, then both right ones (a table
 *     related to itself, a table exactly above another one).
 */
export function sides(
  a: Span,
  ay: number,
  b: Span,
  by: number,
  points: Point[] = [],
  m: Metrics = DEFAULT,
): [Anchor, Anchor] {
  if (points.length) {
    const first = points[0];
    const last = points[points.length - 1];
    return [anchor(a, ay, first.x >= a.x + a.w / 2), anchor(b, by, last.x >= b.x + b.w / 2)];
  }
  if (m.straight) {
    // in the order of preference: the first of the closest ones wins
    const pairs: [boolean, boolean][] = [
      [true, false],
      [false, true],
      [true, true],
      [false, false],
    ];
    const edge = (span: Span, right: boolean) => (right ? span.x + span.w : span.x);
    let best = pairs[0];
    let distance = Infinity;
    for (const pair of pairs) {
      const d = Math.abs(edge(a, pair[0]) - edge(b, pair[1]));
      if (d < distance) {
        best = pair;
        distance = d;
      }
    }
    return [anchor(a, ay, best[0]), anchor(b, by, best[1])];
  }
  const room = m.stub * 2 + 8;
  if (a.x + a.w + room <= b.x) return [anchor(a, ay, true), anchor(b, by, false)];
  if (b.x + b.w + room <= a.x) return [anchor(a, ay, false), anchor(b, by, true)];
  return [anchor(a, ay, true), anchor(b, by, true)];
}

/**
 * The curve between the ends of both stubs, through the given points: one cubic bezier between each two
 * neighbours. It leaves and enters the stubs horizontally and passes every point smoothly (the tangent in
 * a point is parallel to the line between its neighbours, its length is limited by the nearer neighbour, which
 * keeps the curve from overshooting).
 *
 * With straight lines (Metrics.straight) each segment is a straight line between two neighbours. It is still
 * given as a cubic bezier (the control points lie on the line), so everything working on segments stays the same.
 */
export function routeSegments(from: Anchor, to: Anchor, points: Point[] = [], m: Metrics = DEFAULT): Segment[] {
  const knots = [tip(from, m), ...points, tip(to, m)];
  const last = knots.length - 1;
  if (m.straight) {
    const between = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    return knots.slice(1).map((b, i) => [knots[i], between(knots[i], b, 1 / 3), between(knots[i], b, 2 / 3), b]);
  }
  const reach = (a: Point, b: Point) => Math.max(40, Math.abs(b.x - a.x) / 2);

  // offset of the control point following the knot (the one preceding it is mirrored)
  const tangents: Point[] = knots.map((knot, i) => {
    if (i === 0) return { x: from.dir * reach(knot, knots[1]), y: 0 };
    if (i === last) return { x: -to.dir * reach(knots[last - 1], knot), y: 0 };
    const prev = knots[i - 1];
    const next = knots[i + 1];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const length = Math.hypot(dx, dy) || 1;
    const nearer = Math.min(Math.hypot(knot.x - prev.x, knot.y - prev.y), Math.hypot(next.x - knot.x, next.y - knot.y));
    return { x: ((dx / length) * nearer) / 3, y: ((dy / length) * nearer) / 3 };
  });

  const segments: Segment[] = [];
  for (let i = 0; i < last; i += 1) {
    const a = knots[i];
    const b = knots[i + 1];
    segments.push([
      a,
      { x: a.x + tangents[i].x, y: a.y + tangents[i].y },
      { x: b.x - tangents[i + 1].x, y: b.y - tangents[i + 1].y },
      b,
    ]);
  }
  return segments;
}

/**
 * Straight lines only: a point of a route being moved snaps to where one of its lines gets vertical or
 * horizontal. `neighbours` are the two points its lines lead to (a point of the route or the end of a stub).
 * Closer than `threshold` to the x of a neighbour: it takes that x (the line to that neighbour is vertical),
 * the same with y (horizontal). The two axes are independent, on each the nearest neighbour wins, so a point
 * can snap to one neighbour vertically and to the other one horizontally: a right angle.
 */
export function snapPoint(point: Point, neighbours: Point[], threshold: number): Point {
  const nearest = (value: number, candidates: number[]) => {
    let best = value;
    let distance = threshold;
    for (const candidate of candidates) {
      if (Math.abs(candidate - value) <= distance) {
        best = candidate;
        distance = Math.abs(candidate - value);
      }
    }
    return best;
  };
  const xs = neighbours.map((n) => n.x);
  const ys = neighbours.map((n) => n.y);
  return { x: nearest(point.x, xs), y: nearest(point.y, ys) };
}

export function segmentsPath(segments: Segment[]): string {
  const [start] = segments[0];
  const curves = segments.map(([, c1, c2, end]) => `C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${end.x} ${end.y}`);
  return `M ${start.x} ${start.y} ${curves.join(" ")}`;
}

export function segmentAt([a, b, c, d]: Segment, t: number): Point {
  const u = 1 - t;
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return {
    x: k[0] * a.x + k[1] * b.x + k[2] * c.x + k[3] * d.x,
    y: k[0] * a.y + k[1] * b.y + k[2] * c.y + k[3] * d.y,
  };
}

// a point of the line which is never one of the points of the route: the place for the buttons of a line
export const segmentsMiddle = (segments: Segment[]) => segmentAt(segments[Math.floor((segments.length - 1) / 2)], 0.5);

/**
 * Index of the segment passing closest to the point. A point added to the route at that index lands
 * between the right two neighbours.
 */
export function nearestSegment(segments: Segment[], point: Point): number {
  const samples = 24;
  let best = 0;
  let bestDistance = Infinity;
  segments.forEach((segment, index) => {
    for (let i = 0; i <= samples; i += 1) {
      const p = segmentAt(segment, i / samples);
      const distance = Math.hypot(p.x - point.x, p.y - point.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    }
  });
  return best;
}

/**
 * What is drawn at the end of a relation, from the edge of the table to the end of the stub:
 *   "many": a crow's foot, three lines spreading from the end of the stub to the table
 *   "one":  a straight line with a bar across it
 * Either way the curve continues from the same distance from the table.
 */
export function endMark(a: Anchor, kind: "one" | "many", m: Metrics = DEFAULT): string {
  const end = tip(a, m);
  const spread = m.spread;
  if (kind === "many") {
    return [-spread, 0, spread].map((dy) => `M ${end.x} ${end.y} L ${a.x} ${a.y + dy}`).join(" ");
  }
  const bar = a.x + (a.dir * m.stub) / 2;
  return `M ${a.x} ${a.y} L ${end.x} ${end.y} M ${bar} ${a.y - spread} L ${bar} ${a.y + spread}`;
}
