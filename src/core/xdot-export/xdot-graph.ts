/**
 * From a drawing to a graph (ADR-004): the layers the xdot backend recorded, joined to the boxes and names of
 * the layout. The result is what the writer (`core/xdot/xdot-writer.ts`) turns into text.
 *
 * - A leaf is a **node**, named by its path (decision 2). Its shapes are the layer of its group.
 * - A container is a **cluster**, `cluster_` and its name, with its box and title, around the clusters and the
 *   nodes of what it holds (#423). One that holds nothing that is drawn is a leaf.
 * - A link is an **edge**. The edges are in the order of the source, and each link is its own edge, so
 *   parallel links stay apart (#422). Its parts go to the attributes Graphviz has for them (decision 7).
 * - A **note** is a node, and its connector an edge (#431). Where the note draws the connector as part of its
 *   own outline, the edge has the route and no drawing.
 * - A link that ends at a container ends at the container's **anchor** (decision 3): a node inside the cluster
 *   that has the container's name and no drawing. The edge says `lhead` or `ltail`, and the graph `compound`.
 * - A link that the engine drew as several (`XdotLink.also`) is **one edge**, from the tail of the first to the
 *   head of the last, and a place that is no element (`XdotElement.anchor`) is an anchor too (#428).
 * - Everything else is drawn on the **page**: what is in no group, and a link with an end that is not drawn.
 * - An **image** is an attribute of the graph, `_image_<n>_`, that the steps drawing it name (decision 4).
 *
 * Upstream PlantUML has no such output.
 */
import type { LinkPart } from '../klimt/drawing/link-part.js';
import type { XdotLayer } from '../klimt/drawing/xdot/xdot-graphics.js';
import { UGroupType } from '../klimt/shape/UGroup.js';
import { escString } from '../xdot/xdot-text.js';
import type { XdotAttributes, XdotCluster, XdotEdge, XdotGraph, XdotNode, XdotStep } from '../xdot/xdot-types.js';
import type { XdotElement, XdotLink, XdotLinkEnds } from './xdot-picture.js';
import { fromTailToHead, joinedRoute, routeOf } from './xdot-route.js';

/** What {@link buildXdotGraph} reads. */
export interface XdotGraphInput {
  /** The size of the page. */
  readonly width: number;
  readonly height: number;
  /** In drawing order. */
  readonly layers: readonly XdotLayer[];
  /** The data of each image that a step names, by that name (decision 4). */
  readonly images: ReadonlyMap<string, string>;
  readonly elements: readonly XdotElement[];
  /** In the order of the source. */
  readonly links: readonly XdotLink[];
}

/**
 * A hint for a viewer, not API (decision 5): the node's outline for its overview, hit test and highlight is its
 * box. Without it a viewer takes Graphviz's default, an ellipse.
 */
const NODE_ATTRIBUTES = { shape: 'box' } as const;

/**
 * What an anchor is written with (decision 3): nothing to see, and no text. Without `label` Graphviz takes the
 * node's name as its label.
 */
export const ANCHOR_ATTRIBUTES: XdotAttributes = { shape: 'none', style: 'invis', label: '' };

/** Graphviz reads a subgraph as a cluster when its name starts with this. */
const CLUSTER_PREFIX = 'cluster_';

/** What tells Graphviz that an edge may end at a cluster (`lhead`, `ltail`). */
const COMPOUND_ATTRIBUTES = { compound: 'true' } as const;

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
const NO_DRAWINGS = (): EdgeDrawings => ({
  draw: [],
  headDraw: [],
  tailDraw: [],
  label: [],
  headLabel: [],
  tailLabel: [],
});

/** An element while its layers are still being read. */
interface Draft {
  readonly name: string;
  readonly element: XdotElement;
  readonly steps: XdotStep[];
}

function isContainer(element: XdotElement): boolean {
  return element.children.length > 0;
}

/** Every element of the tree, depth first. */
function allOf(elements: readonly XdotElement[]): XdotElement[] {
  return elements.flatMap((element) => [element, ...allOf(element.children)]);
}

/**
 * The name of each element, by uid. DOT merges two nodes of one name, so of the elements with one path the one
 * made second gets `#2`, the third `#3` (decision 2). The first keeps the path, whatever is drawn before it. A
 * container is counted with the leaves: its anchor is a node of its name.
 */
function namesOf(elements: readonly XdotElement[]): Map<string, string> {
  const taken = new Map<string, number>();
  const names = new Map<string, string>();
  for (const { uid, path } of [...elements].sort((a, b) => a.order - b.order)) {
    const count = (taken.get(path) ?? 0) + 1;
    taken.set(path, count);
    // A backslash is doubled, as in every text the export writes: DOT cannot hold one before a quote or the end.
    names.set(uid, escString(count === 1 ? path : `${path}#${count}`));
  }
  return names;
}

/** A draft for each element, by uid, in the order of the tree. */
function draftsOf(elements: readonly XdotElement[]): Map<string, Draft> {
  const all = allOf(elements);
  const names = namesOf(all);
  return new Map(all.map((element) => [element.uid, { name: names.get(element.uid)!, element, steps: [] }]));
}

function boxOf({ x, y, width, height }: XdotElement): Pick<XdotNode, 'x' | 'y' | 'width' | 'height'> {
  return { x, y, width, height };
}

/**
 * Graphviz draws `_draw_` and then `_ldraw_`. The steps from the first text on are the label, so that the order
 * of drawing stays as it was.
 */
function drawnOf(steps: readonly XdotStep[]): Pick<XdotNode, 'draw' | 'label'> {
  const firstText = steps.findIndex((step) => step.op === 'text');
  const split = firstText === -1 ? steps.length : firstText;
  return { draw: steps.slice(0, split), label: steps.slice(split) };
}

function nodeOf({ name, element, steps }: Draft): XdotNode {
  const attributes = { ...element.attributes, ...NODE_ATTRIBUTES };
  return { name, ...boxOf(element), attributes, ...drawnOf(steps) };
}

/** The anchor of a container, or of a place that is no element: a point at the middle of its box. */
function anchorOf({ name, element }: Draft): XdotNode {
  const [x, y] = [element.x + element.width / 2, element.y + element.height / 2];
  return { name, x, y, width: 0, height: 0, attributes: ANCHOR_ATTRIBUTES, draw: [], label: [] };
}

function clusterNameOf({ name }: Draft): string {
  return `${CLUSTER_PREFIX}${name}`;
}

/** Each step of a link's layer, under the part that was named last before it; the line until one is named. */
function drawingsOf(layer: XdotLayer): EdgeDrawings {
  const drawings = NO_DRAWINGS();
  let part: LinkPart = 'line';
  let next = 0;
  layer.steps.forEach((step, index) => {
    while (next < layer.parts.length && layer.parts[next]!.from <= index) part = layer.parts[next++]!.part;
    drawings[PART_DRAWING[part]].push(step);
  });
  return drawings;
}

/** What a layer is read with. */
interface Drafts {
  readonly elements: ReadonlyMap<string, Draft>;
  readonly links: ReadonlyMap<string, XdotLink>;
  /** The edge of each link that is drawn between two elements, by the link's uid. */
  readonly edges: Map<string, XdotEdge>;
  /** The uid of each container that an edge ends at. */
  readonly anchored: Set<string>;
  /** The uid of each group that is one of several its link is drawn in. */
  readonly cutGroups: ReadonlySet<string>;
  /** The layers of those groups as they come, by the uid of the group. */
  readonly pieces: Map<string, XdotLayer>;
}

/** `lhead` or `ltail` for an end that is a container. */
function clusterEnd(key: 'lhead' | 'ltail', end: Draft): XdotAttributes {
  return isContainer(end.element) ? { [key]: clusterNameOf(end) } : {};
}

/**
 * The attributes of an edge from `tail` to `head`. An end that is a container is anchored: its cluster gets the
 * node the edge ends at, and the edge names the cluster (ADR-004, decision 3).
 */
function endedAt(attributes: XdotAttributes, tail: Draft, head: Draft, drafts: Drafts): XdotAttributes {
  for (const { element } of [tail, head]) if (isContainer(element)) drafts.anchored.add(element.uid);
  return { ...attributes, ...clusterEnd('ltail', tail), ...clusterEnd('lhead', head) };
}

/** One group of a link, with the elements it runs between. */
interface Piece {
  readonly tail: Draft;
  readonly head: Draft;
  readonly drawings: EdgeDrawings;
}

/** The ends that the group of a link's layer names. */
function groupEndsOf(layer: XdotLayer | undefined): XdotLinkEnds {
  const group = layer?.group;
  return { tail: group?.get(UGroupType.DATA_ENTITY_1_UID) ?? '', head: group?.get(UGroupType.DATA_ENTITY_2_UID) ?? '' };
}

/**
 * The piece that a link's layer draws, undefined unless both of its ends are drawn. The ends are those the link
 * states (`XdotLink.ends`), or else those its group names.
 */
function pieceOf(layer: XdotLayer | undefined, drafts: Drafts, ends = groupEndsOf(layer)): Piece | undefined {
  const tail = drafts.elements.get(ends.tail);
  const head = drafts.elements.get(ends.head);
  if (layer === undefined || tail === undefined || head === undefined) return undefined;
  return { tail, head, drawings: drawingsOf(layer) };
}

/** Every part of every piece, in order: the parts of the first, then those of the next. */
function allDrawings(
  pieces: readonly { readonly drawings: Readonly<Record<keyof EdgeDrawings, readonly XdotStep[]>> }[],
): EdgeDrawings {
  const all = NO_DRAWINGS();
  for (const { drawings } of pieces) for (const part of Object.values(PART_DRAWING)) all[part].push(...drawings[part]);
  return all;
}

/**
 * The edge of a link from the pieces it is drawn in, in order from its tail to its head: one piece for a link
 * with a group of its own, several for a link that the engine cut (`XdotLink.also`).
 */
function edgeOf(pieces: readonly Piece[], link: XdotLink, drafts: Drafts): XdotEdge {
  const [tail, head] = [pieces[0]!.tail, pieces.at(-1)!.head];
  const route =
    link.route ??
    joinedRoute(pieces.map((piece) => routeOf(piece.drawings.draw, piece.tail.element, piece.head.element)));
  const attributes = endedAt(link.attributes, tail, head, drafts);
  return { tail: tail.name, head: head.name, route, attributes, ...allDrawings(pieces) };
}

/** A link that is drawn in several groups. */
type CutLink = XdotLink & { readonly also: readonly string[] };

const isCut = (link: XdotLink): link is CutLink => link.also !== undefined;

/** The uid of each group a link is drawn in, from its tail to its head. */
function groupsOf(link: CutLink): string[] {
  return [link.uid, ...link.also];
}

/**
 * The edge of a link that is drawn in several groups, once every one of them was read. Undefined where a piece is
 * missing or has an end that is not drawn: what was drawn of the link then stays on the page.
 */
function cutEdgeOf(link: CutLink, drafts: Drafts): XdotEdge | undefined {
  const ends = [link.ends, ...(link.alsoEnds ?? [])];
  const pieces = groupsOf(link).map((uid, index) => pieceOf(drafts.pieces.get(uid), drafts, ends[index]));
  return pieces.every((piece) => piece !== undefined) ? edgeOf(pieces, link, drafts) : undefined;
}

/**
 * The edge of a link that its note draws: the route, and nothing to draw. Undefined unless both ends are drawn.
 */
function connectorEdgeOf({ attributes, connector }: XdotLink, drafts: Drafts): XdotEdge | undefined {
  const tail = drafts.elements.get(connector?.tail ?? '');
  const head = drafts.elements.get(connector?.head ?? '');
  if (connector === undefined || tail === undefined || head === undefined) return undefined;
  const route = fromTailToHead(connector.points, tail.element, head.element);
  // A composite state that svek lays out as one leaf is a cluster here, and its note draws the line to it.
  return {
    tail: tail.name,
    head: head.name,
    route,
    attributes: endedAt(attributes, tail, head, drafts),
    ...NO_DRAWINGS(),
  };
}

/**
 * Files the steps of `layer` under its element or its edge. False when it is neither: it is drawn on the page. An
 * element that its pass named owns the layer, whatever group the steps are shown in (`XdotLayer.element`). A
 * group that is one part of an element names it with `DATA_ENTITY_UID`: the head, the lifeline and the tail of a
 * sequence participant are three groups of one element (`Participant.java:233-262`, #444).
 */
function fileLayer(layer: XdotLayer, drafts: Drafts): boolean {
  const uid = layer.element ?? layer.group?.get(UGroupType.DATA_UID) ?? '';
  const element = drafts.elements.get(uid) ?? partOwnerOf(layer, drafts);
  if (element !== undefined) return fileElementLayer(layer, element);
  if (drafts.cutGroups.has(uid)) {
    drafts.pieces.set(uid, layer);
    return true;
  }
  return fileLinkLayer(layer, drafts.links.get(uid), drafts);
}

/** The element that a layer's group is a part of, where the group says so. */
function partOwnerOf(layer: XdotLayer, drafts: Drafts): Draft | undefined {
  return drafts.elements.get(layer.group?.get(UGroupType.DATA_ENTITY_UID) ?? '');
}

/**
 * The edge of a link's layer. False unless it is a link of the diagram and both of its ends are drawn. A further
 * layer that names the same link adds its drawing to the edge: an activity arrow is drawn in pieces (#455).
 */
function fileLinkLayer(layer: XdotLayer, link: XdotLink | undefined, drafts: Drafts): boolean {
  if (link === undefined) return false;
  const piece = pieceOf(layer, drafts, link.ends);
  if (piece === undefined) return false;
  const edge = drafts.edges.get(link.uid);
  const drawn =
    edge === undefined ? edgeOf([piece], link, drafts) : { ...edge, ...allDrawings([{ drawings: edge }, piece]) };
  drafts.edges.set(link.uid, drawn);
  return true;
}

/** An anchor has no drawing: what the place it stands for draws is drawn on the page. */
function fileElementLayer(layer: XdotLayer, { element, steps }: Draft): boolean {
  if (element.anchor === true) return false;
  steps.push(...layer.steps);
  return true;
}

/**
 * The edge of each link that is drawn in several groups. The steps of one that makes no edge are handed to
 * `page`, in the order they were drawn.
 */
function fileCutLinks(links: readonly CutLink[], drafts: Drafts, page: XdotStep[]): void {
  for (const link of links) {
    const edge = cutEdgeOf(link, drafts);
    if (edge !== undefined) drafts.edges.set(link.uid, edge);
    else for (const uid of groupsOf(link)) page.push(...(drafts.pieces.get(uid)?.steps ?? []));
  }
}

/** The clusters and the nodes of `elements`, in the order of the tree. */
function contentOf(elements: readonly XdotElement[], drafts: Drafts): Pick<XdotGraph, 'clusters' | 'nodes'> {
  const of = (wanted: boolean): Draft[] =>
    elements.filter((element) => isContainer(element) === wanted).map(({ uid }) => drafts.elements.get(uid)!);
  const nodes = of(false).map((draft) => (draft.element.anchor === true ? anchorOf(draft) : nodeOf(draft)));
  return { clusters: of(true).map((draft) => clusterOf(draft, drafts)), nodes };
}

/** The cluster of a container. Its anchor, if a link needs one, comes before the nodes it holds. */
function clusterOf(draft: Draft, drafts: Drafts): XdotCluster {
  const { element, steps } = draft;
  const { clusters, nodes } = contentOf(element.children, drafts);
  const anchor = drafts.anchored.has(element.uid) ? [anchorOf(draft)] : [];
  return {
    name: clusterNameOf(draft),
    ...boxOf(element),
    attributes: element.attributes,
    ...drawnOf(steps),
    clusters,
    nodes: [...anchor, ...nodes],
  };
}

/** The graph of a drawing. */
export function buildXdotGraph(input: XdotGraphInput): XdotGraph {
  const links = new Map(input.links.map((link) => [link.uid, link]));
  const cut = input.links.filter(isCut);
  const drafts: Drafts = {
    elements: draftsOf(input.elements),
    links,
    edges: new Map(),
    anchored: new Set(),
    cutGroups: new Set(cut.flatMap(groupsOf)),
    pieces: new Map(),
  };
  const page: XdotStep[] = [];
  for (const layer of input.layers) if (!fileLayer(layer, drafts)) page.push(...layer.steps);
  fileCutLinks(cut, drafts, page);
  const edges = input.links.flatMap((link) => drafts.edges.get(link.uid) ?? connectorEdgeOf(link, drafts) ?? []);
  const compound = drafts.anchored.size > 0 ? COMPOUND_ATTRIBUTES : {};
  // Each image once, as an attribute of the graph, whatever draws it and however often.
  const attributes = { ...compound, ...Object.fromEntries(input.images) };
  const { width, height } = input;
  return { width, height, attributes, draw: page, label: [], ...contentOf(input.elements, drafts), edges };
}

function elementNodesOf({ clusters, nodes }: Pick<XdotGraph, 'clusters' | 'nodes'>): number {
  const own = nodes.filter((node) => node.attributes !== ANCHOR_ATTRIBUTES).length;
  return clusters.reduce((count, cluster) => count + elementNodesOf(cluster), own);
}

/** How many nodes of a graph are elements of the diagram, at any depth: an anchor is none. */
export function elementNodeCount(graph: XdotGraph): number {
  return elementNodesOf(graph);
}
