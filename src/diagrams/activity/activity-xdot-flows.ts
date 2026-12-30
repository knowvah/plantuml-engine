/**
 * The ways through the arrows of an activity layout, for its xdot export (#455).
 *
 * Upstream draws the flow as pieces. A `Connection` names the two tiles it runs between, which may be whole
 * branches (`Connection.java:43-45`), and some name none: the line that gathers the ways out of an `elseif` chain
 * is `ConnectionHline`, built with `super(null, null)` (`vcompact/FtileIfLongHorizontal.java:476-511`). Where
 * such pieces meet is not said anywhere: they are drawn so that one ends on another. The layout keeps the same
 * pieces (`ActivityEdgeGeo`), so the export follows them as a reader of the picture does:
 *
 * - a piece runs from its first point to its last;
 * - a piece that ends on another goes on along that one, to its head;
 * - a piece that starts on another comes from that one's tail;
 * - a gathering line has no direction, and the flow passes it either way.
 *
 * A gathering line may have no arrow that starts on it. Upstream merges two arrows where one ends at the start of
 * the other (`Snake.java:303-328`), but never the line (`withMerge(MergeStrategy.NONE)`, `:507`): the way out was
 * then merged with the arrow of the branch above it, and runs through the line.
 *
 * A flow is one way from a step to a step. Upstream PlantUML has no such reading: it has no output that needs one.
 */
import { SAME_POINT } from '../../core/xdot-export/xdot-route.js';

export interface FlowPoint {
  readonly x: number;
  readonly y: number;
}

/** One arrow of the layout. */
export interface FlowPiece {
  /** Two points or more, from its tail to its head. */
  readonly points: readonly FlowPoint[];
  /** The step its first point is on, if it is on one. */
  readonly tail?: string;
  /** The step its last point is on, if it is on one. */
  readonly head?: string;
  /** Whether it is a line that gathers the ways out of the branches of an `if`: it has no tip and no direction. */
  readonly gathers: boolean;
}

/** One way from a step to a step. */
export interface Flow {
  readonly tail: string;
  readonly head: string;
  /** The pieces of the way, by their place in the list: the first leaves `tail`, the last arrives at `head`. */
  readonly pieces: readonly number[];
  /** The points of the way. */
  readonly points: readonly FlowPoint[];
}

/** A place on a piece: how far along it, from its first point. */
interface Place {
  readonly piece: number;
  readonly at: number;
}

/** Where the flow can leave a piece, and the place it goes on from. */
interface Exit {
  readonly at: number;
  readonly to: Place;
}

/** A piece as the flow reads it. */
interface Rail extends FlowPiece {
  /** How far each point is along the piece. */
  readonly along: readonly number[];
  readonly length: number;
  readonly exits: Exit[];
}

const distance = (a: FlowPoint, b: FlowPoint): number => Math.hypot(a.x - b.x, a.y - b.y);

/** How far along the segment from `a` to `b` the point `p` lies, if it lies on it. */
function onSegment(p: FlowPoint, a: FlowPoint, b: FlowPoint): number | undefined {
  const length = distance(a, b);
  const t = length === 0 ? 0 : ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (length * length);
  const clamped = Math.min(Math.max(t, 0), 1);
  const nearest = { x: a.x + clamped * (b.x - a.x), y: a.y + clamped * (b.y - a.y) };
  return distance(p, nearest) <= SAME_POINT ? clamped * length : undefined;
}

/** How far along `rail` the point lies, where it first does. */
function placeOn(point: FlowPoint, rail: Rail): number | undefined {
  for (let i = 0; i + 1 < rail.points.length; i++) {
    const at = onSegment(point, rail.points[i]!, rail.points[i + 1]!);
    if (at !== undefined) return rail.along[i]! + at;
  }
  return undefined;
}

function railOf(piece: FlowPiece): Rail {
  const along = [0];
  for (let i = 1; i < piece.points.length; i++)
    along.push(along[i - 1]! + distance(piece.points[i - 1]!, piece.points[i]!));
  return { ...piece, along, length: along.at(-1)!, exits: [] };
}

/** Joins the ends of a piece that are on no step to every piece they lie on. */
function joinEnds(piece: number, rails: readonly Rail[]): void {
  const rail = rails[piece]!;
  rails.forEach((target, other) => {
    if (other === piece) return;
    const tailAt = rail.tail === undefined ? placeOn(rail.points[0]!, target) : undefined;
    if (tailAt !== undefined) {
      target.exits.push({ at: tailAt, to: { piece, at: 0 } });
      if (rail.gathers) rail.exits.push({ at: 0, to: { piece: other, at: tailAt } });
    }
    const headAt = rail.head === undefined ? placeOn(rail.points.at(-1)!, target) : undefined;
    if (headAt !== undefined) {
      rail.exits.push({ at: rail.length, to: { piece: other, at: headAt } });
      // The flow does not go up an arrow from its tip; a line it does.
      if (rail.gathers) target.exits.push({ at: headAt, to: { piece, at: rail.length } });
    }
  });
}

/** Where `rail` runs through `line`, a level line of two points: how far along each, if it does. */
function crossingOf(line: Rail, rail: Rail): { at: number; along: number } | undefined {
  const [start, end] = [line.points[0]!, line.points.at(-1)!];
  for (let i = 0; i + 1 < rail.points.length; i++) {
    const [a, b] = [rail.points[i]!, rail.points[i + 1]!];
    const through = Math.min(a.y, b.y) < start.y - SAME_POINT && Math.max(a.y, b.y) > start.y + SAME_POINT;
    const at = through && a.x === b.x ? onSegment({ x: a.x, y: start.y }, start, end) : undefined;
    if (at !== undefined) return { at, along: rail.along[i]! + Math.abs(start.y - a.y) };
  }
  return undefined;
}

/**
 * Joins a gathering line that no arrow starts on to the arrow that runs through it. In the layouts of the fixtures
 * and the corpus no line has both, and none has two running through; with two, neither is known to be the way out.
 */
function joinMergedOut(piece: number, rails: readonly Rail[]): void {
  const line = rails[piece]!;
  const level = line.points.length === 2 && line.points[0]!.y === line.points[1]!.y;
  if (!line.gathers || !level || line.exits.some(({ to }) => to.at === 0 && !rails[to.piece]!.gathers)) return;
  const through = rails.flatMap((rail, other) => {
    const crossing = rail.gathers ? undefined : crossingOf(line, rail);
    return crossing === undefined ? [] : [{ at: crossing.at, to: { piece: other, at: crossing.along } }];
  });
  if (through.length === 1) line.exits.push(through[0]!);
}

function railsOf(pieces: readonly FlowPiece[]): Rail[] {
  const rails = pieces.map(railOf);
  rails.forEach((_, piece) => joinEnds(piece, rails));
  rails.forEach((_, piece) => joinMergedOut(piece, rails));
  return rails;
}

/** One piece on a way: where the flow came onto it, and from which stretch. */
interface Visit {
  readonly piece: number;
  readonly from: number;
  /** The stretch before it, and where the flow left that piece. */
  readonly before?: { readonly visit: Visit; readonly to: number };
}

/** The places the flow reaches next from `visit`: a piece with a direction leaves behind what it has passed. */
function nextOf(visit: Visit, rails: readonly Rail[]): Visit[] {
  const { gathers, exits } = rails[visit.piece]!;
  return exits
    .filter(({ at }) => gathers || at >= visit.from - SAME_POINT)
    .map(({ at, to }) => ({ piece: to.piece, from: to.at, before: { visit, to: at } }));
}

/** The first visit of each piece that the flow reaches from `start`. */
function reachedFrom(start: Visit, rails: readonly Rail[]): Map<number, Visit> {
  const reached = new Map<number, Visit>();
  const earliest = new Map<number, number>();
  const queue: Visit[] = [start];
  for (let i = 0; i < queue.length; i++) {
    const visit = queue[i]!;
    // On a piece it has been on as early, the flow finds nothing new.
    const from = rails[visit.piece]!.gathers ? 0 : visit.from;
    if ((earliest.get(visit.piece) ?? Infinity) <= from + SAME_POINT) continue;
    earliest.set(visit.piece, from);
    if (!reached.has(visit.piece)) reached.set(visit.piece, visit);
    queue.push(...nextOf(visit, rails));
  }
  return reached;
}

/** The points of `rail` from `from` to `to` along it, either way. */
function stretchOf(rail: Rail, from: number, to: number): FlowPoint[] {
  const at = (along: number): FlowPoint => {
    const i = Math.max(
      1,
      rail.along.findIndex((mark) => mark >= along - SAME_POINT),
    );
    const [a, b] = [rail.points[i - 1]!, rail.points[i]!];
    const t = (along - rail.along[i - 1]!) / (rail.along[i]! - rail.along[i - 1]! || 1);
    return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
  };
  const [low, high] = [Math.min(from, to), Math.max(from, to)];
  const inside = rail.points.filter((_, i) => rail.along[i]! > low + SAME_POINT && rail.along[i]! < high - SAME_POINT);
  const forward = [at(low), ...inside, at(high)];
  return from <= to ? forward : forward.reverse();
}

/** The way that ends with `arrival`, from the step it left to the step it arrives at. */
function flowOf(arrival: Visit, rails: readonly Rail[]): Flow {
  const way: Visit[] = [];
  for (let visit: Visit | undefined = arrival; visit !== undefined; visit = visit.before?.visit) way.unshift(visit);
  const points: FlowPoint[] = [];
  way.forEach((visit, i) => {
    const rail = rails[visit.piece]!;
    // Where the flow left this piece: where the next one says it came from, or the head of the last.
    const to = way[i + 1]?.before?.to ?? rail.length;
    for (const point of stretchOf(rail, visit.from, to)) {
      if (points.length === 0 || distance(points.at(-1)!, point) > SAME_POINT) points.push(point);
    }
  });
  const [first, last] = [rails[way[0]!.piece]!, rails[arrival.piece]!];
  // The first piece leaves a step and the last arrives at one: `arrivalsFrom` starts and ends there.
  return { tail: first.tail!, head: last.head!, pieces: way.map((visit) => visit.piece), points };
}

/**
 * Every way from a step to a step, one for each pair of a piece that leaves a step and a piece that arrives at
 * one, by the first and then by the second. An arrow between two steps is the way of its own. After them comes one
 * way for each piece that lies between two steps and is on none of those: it leaves another and comes back to it.
 */
export function flowsOf(pieces: readonly FlowPiece[]): Flow[] {
  const rails = railsOf(pieces);
  const arrives = ({ piece }: Visit): boolean => rails[piece]!.head !== undefined;
  const searches = rails.flatMap((rail, piece) =>
    rail.tail === undefined ? [] : [reachedFrom({ piece, from: 0 }, rails)],
  );
  const flows = searches.flatMap((reached) =>
    [...reached.values()]
      .filter(arrives)
      .sort((a, b) => a.piece - b.piece)
      .map((arrival) => flowOf(arrival, rails)),
  );
  const passed = new Set(flows.flatMap((flow) => flow.pieces));
  rails.forEach((_, piece) => {
    const visit = passed.has(piece) ? undefined : searches.find((reached) => reached.has(piece))?.get(piece);
    const arrival = visit === undefined ? undefined : [...reachedFrom(visit, rails).values()].find(arrives);
    if (arrival === undefined) return;
    const flow = flowOf(arrival, rails);
    flows.push(flow);
    for (const each of flow.pieces) passed.add(each);
  });
  return flows;
}
