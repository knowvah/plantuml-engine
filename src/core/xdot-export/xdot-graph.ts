/**
 * From a drawing to a graph (ADR-004): the layers the xdot backend recorded, joined to the boxes and names of
 * the layout. The result is what the writer (`core/xdot/xdot-writer.ts`) turns into text.
 *
 * - A leaf is a **node**, named by its path (decision 2). Its shapes are the layer of its group.
 * - A link between two leaves is an **edge**. The edges are in the order of the source, and each link is its
 *   own edge, so parallel links stay apart (#422). Its parts go to the attributes Graphviz has for them
 *   (decision 7).
 * - Everything else is drawn on the **page**: what is in no group, the box and title of a container, and a
 *   link that ends at a container. #423 makes those clusters and edges.
 *
 * Upstream PlantUML has no such output.
 */
import type { LinkPart } from '../klimt/drawing/link-part.js';
import { lineTo } from '../klimt/drawing/xdot/xdot-geometry.js';
import type { XdotLayer } from '../klimt/drawing/xdot/xdot-graphics.js';
import { UGroupType } from '../klimt/shape/UGroup.js';
import { escString } from '../xdot/xdot-text.js';
import type { XdotEdge, XdotGraph, XdotNode, XdotStep } from '../xdot/xdot-types.js';
import type { XdotElement, XdotLink } from './xdot-picture.js';

/** What {@link buildXdotGraph} reads. */
export interface XdotGraphInput {
  /** The size of the page. */
  readonly width: number;
  readonly height: number;
  /** In drawing order. */
  readonly layers: readonly XdotLayer[];
  readonly elements: readonly XdotElement[];
  /** In the order of the source. */
  readonly links: readonly XdotLink[];
}

/**
 * A hint for a viewer, not API (decision 5): the node's outline for its overview, hit test and highlight is its
 * box. Without it a viewer takes Graphviz's default, an ellipse.
 */
const NODE_ATTRIBUTES = { shape: 'box' } as const;

/** The attribute of an edge that each part of a link is drawn in. */
const PART_DRAWING = {
  line: 'draw',
  head: 'headDraw',
  tail: 'tailDraw',
  label: 'label',
  headLabel: 'headLabel',
  tailLabel: 'tailLabel',
} as const satisfies Record<LinkPart, keyof XdotEdge>;

type EdgeDrawings = Record<(typeof PART_DRAWING)[LinkPart], XdotStep[]>;

/** A node while its layers are still being read. */
interface NodeDraft {
  readonly name: string;
  readonly element: XdotElement;
  readonly steps: XdotStep[];
}

/** The leaves of the tree, depth first. */
function leavesOf(elements: readonly XdotElement[]): XdotElement[] {
  return elements.flatMap((element) => (element.children.length === 0 ? [element] : leavesOf(element.children)));
}

/**
 * The name of each leaf, by uid. DOT merges two nodes of one name, so of the leaves with one path the one made
 * second gets `#2`, the third `#3` (decision 2). The first keeps the path, whatever is drawn before it.
 */
function namesOf(leaves: readonly XdotElement[]): Map<string, string> {
  const taken = new Map<string, number>();
  const names = new Map<string, string>();
  for (const { uid, path } of [...leaves].sort((a, b) => a.order - b.order)) {
    const count = (taken.get(path) ?? 0) + 1;
    taken.set(path, count);
    // A backslash is doubled, as in every text the export writes: DOT cannot hold one before a quote or the end.
    names.set(uid, escString(count === 1 ? path : `${path}#${count}`));
  }
  return names;
}

/** A node for each leaf, by uid, in the order of the tree. */
function draftsOf(elements: readonly XdotElement[]): Map<string, NodeDraft> {
  const leaves = leavesOf(elements);
  const names = namesOf(leaves);
  return new Map(leaves.map((element) => [element.uid, { name: names.get(element.uid)!, element, steps: [] }]));
}

/**
 * Graphviz draws a node's `_draw_` and then its `_ldraw_`. The steps from the first text on are the label, so
 * that the order of drawing stays as it was.
 */
function nodeOf({ name, element, steps }: NodeDraft): XdotNode {
  const firstText = steps.findIndex((step) => step.op === 'text');
  const split = firstText === -1 ? steps.length : firstText;
  const { x, y, width, height } = element;
  const box = { x, y, width, height };
  const attributes = { ...element.attributes, ...NODE_ATTRIBUTES };
  return { name, ...box, attributes, draw: steps.slice(0, split), label: steps.slice(split) };
}

/** Each step of a link's layer, under the part that was named last before it; the line until one is named. */
function drawingsOf(layer: XdotLayer): EdgeDrawings {
  const drawings: EdgeDrawings = { draw: [], headDraw: [], tailDraw: [], label: [], headLabel: [], tailLabel: [] };
  let part: LinkPart = 'line';
  let next = 0;
  layer.steps.forEach((step, index) => {
    while (next < layer.parts.length && layer.parts[next]!.from <= index) part = layer.parts[next++]!.part;
    drawings[PART_DRAWING[part]].push(step);
  });
  return drawings;
}

function squaredDistance(x: number, y: number, element: XdotElement): number {
  return (x - element.x - element.width / 2) ** 2 + (y - element.y - element.height / 2) ** 2;
}

/** The points of a spline in the other direction. */
function reversed(points: readonly number[]): number[] {
  const result: number[] = [];
  for (let i = points.length - 2; i >= 0; i -= 2) result.push(points[i]!, points[i + 1]!);
  return result;
}

/** The first open line of a link, as a curve of `3n + 1` points: a handwritten link is drawn as straight lines. */
function curveOf(line: readonly XdotStep[]): readonly number[] | undefined {
  const drawn = line.find((step) => step.op === 'bezier' || step.op === 'polyline');
  if (drawn === undefined || drawn.op === 'bezier') return drawn?.points;
  const chain = drawn.points.slice(0, 2);
  for (let i = 2; i < drawn.points.length; i += 2) lineTo(chain, drawn.points[i]!, drawn.points[i + 1]!);
  return chain;
}

/**
 * The route of an edge: the first curve of its line, from the tail to the head as Graphviz writes `pos`. A link
 * is drawn from whichever end the layout started at, so the curve is turned when it starts nearer the head.
 */
function routeOf(line: readonly XdotStep[], tail: XdotElement, head: XdotElement): readonly number[] {
  const points = curveOf(line);
  if (points === undefined) return [];
  const [x0, y0, x1, y1] = [points[0]!, points[1]!, points.at(-2)!, points.at(-1)!];
  const asDrawn = squaredDistance(x0, y0, tail) + squaredDistance(x1, y1, head);
  const turned = squaredDistance(x0, y0, head) + squaredDistance(x1, y1, tail);
  return turned < asDrawn ? reversed(points) : points;
}

/** What a layer is read with. */
interface Drafts {
  readonly nodes: ReadonlyMap<string, NodeDraft>;
  readonly links: ReadonlyMap<string, XdotLink>;
  /** The edge of each link that is drawn between two nodes, by the link's uid. */
  readonly edges: Map<string, XdotEdge>;
}

/** The edge of a link's layer, undefined unless it is a link of the diagram and both of its ends are nodes. */
function edgeOf(layer: XdotLayer, link: XdotLink | undefined, nodes: Drafts['nodes']): XdotEdge | undefined {
  const tail = nodes.get(layer.group?.get(UGroupType.DATA_ENTITY_1_UID) ?? '');
  const head = nodes.get(layer.group?.get(UGroupType.DATA_ENTITY_2_UID) ?? '');
  if (link === undefined || tail === undefined || head === undefined) return undefined;
  const drawings = drawingsOf(layer);
  const route = routeOf(drawings.draw, tail.element, head.element);
  return { tail: tail.name, head: head.name, route, attributes: link.attributes, ...drawings };
}

/** Files the steps of `layer` under its node or its edge. False when it is neither: it is drawn on the page. */
function fileLayer(layer: XdotLayer, drafts: Drafts): boolean {
  const uid = layer.group?.get(UGroupType.DATA_UID) ?? '';
  const node = drafts.nodes.get(uid);
  if (node !== undefined) {
    node.steps.push(...layer.steps);
    return true;
  }
  const edge = edgeOf(layer, drafts.links.get(uid), drafts.nodes);
  if (edge !== undefined) drafts.edges.set(uid, edge);
  return edge !== undefined;
}

/** The graph of a drawing. */
export function buildXdotGraph(input: XdotGraphInput): XdotGraph {
  const links = new Map(input.links.map((link) => [link.uid, link]));
  const drafts: Drafts = { nodes: draftsOf(input.elements), links, edges: new Map() };
  const page: XdotStep[] = [];
  for (const layer of input.layers) if (!fileLayer(layer, drafts)) page.push(...layer.steps);
  const nodes = [...drafts.nodes.values()].map(nodeOf);
  const edges = input.links.flatMap(({ uid }) => drafts.edges.get(uid) ?? []);
  const { width, height } = input;
  return { width, height, attributes: {}, draw: page, label: [], clusters: [], nodes, edges };
}
