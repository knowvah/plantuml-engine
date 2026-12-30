/**
 * Builders and a reader for the xdot writer's tests (#418): the smallest valid piece of each kind, with the
 * fields a test cares about passed in, and dot-engine's view of a written text as plain data.
 */
import { parse, type Graph } from '@knowvah/dot-engine';
import { readGraph } from '@knowvah/dot-engine/api';
import type { AttributeView } from '@knowvah/dot-engine/api';
import type {
  XdotCluster,
  XdotEdge,
  XdotFont,
  XdotGraph,
  XdotNode,
  XdotPen,
  XdotTextStep,
} from '../../src/core/xdot/xdot-types.js';

export const BLACK = '#000000';
export const WHITE = '#ffffff';
export const RED = '#ff0000';
export const BLUE = '#0000ff';

/** A black, solid line one point wide. */
export const THIN_PEN: XdotPen = { color: BLACK, width: 1, style: 'solid' };
/** What a writer states before the first shape drawn with {@link THIN_PEN}. */
export const THIN_PEN_STATE = 'S 15 -setlinewidth(1) S 5 -solid c 7 -#000000';

export const PLAIN_FONT: XdotFont = { family: 'sans-serif', size: 14, flags: 0 };
/** What a writer states before the first black text in {@link PLAIN_FONT}. */
export const PLAIN_FONT_STATE = 'F 14 10 -sans-serif c 7 -#000000 t 0';

/** Page height used where a test needs y flipped: y 20 becomes 80. */
export const PAGE_HEIGHT = 100;

export function xdotText(text: string, over: Partial<XdotTextStep> = {}): XdotTextStep {
  return { op: 'text', x: 10, y: 20, align: 'left', width: 30, text, color: BLACK, font: PLAIN_FONT, ...over };
}

export function xdotNode(name: string, over: Partial<XdotNode> = {}): XdotNode {
  return { name, x: 0, y: 0, width: 72, height: 36, attributes: {}, draw: [], label: [], ...over };
}

export function xdotCluster(name: string, over: Partial<XdotCluster> = {}): XdotCluster {
  const box = { x: 0, y: 0, width: 100, height: 50 };
  return { name, ...box, attributes: {}, draw: [], label: [], clusters: [], nodes: [], ...over };
}

export function xdotEdge(tail: string, head: string, over: Partial<XdotEdge> = {}): XdotEdge {
  const parts = { draw: [], headDraw: [], tailDraw: [], label: [], headLabel: [], tailLabel: [] };
  return { tail, head, route: [], attributes: {}, ...parts, ...over };
}

export function xdotGraph(over: Partial<XdotGraph> = {}): XdotGraph {
  const empty = { attributes: {}, draw: [], label: [], clusters: [], nodes: [], edges: [] };
  return { width: 200, height: PAGE_HEIGHT, ...empty, ...over };
}

/** What dot-engine read: names and attributes, with an edge's ends as names and a subgraph's parent as a name. */
/** The names of the nodes that a graph or a subgraph holds itself, and its subgraphs by name. */
export interface ReadBackTree {
  readonly nodes: readonly string[];
  readonly clusters: Readonly<Record<string, ReadBackTree>>;
}

export interface ReadBack {
  readonly graph: Record<string, string>;
  /** Which subgraph holds which node: `readGraph` does not say (docs/graphviz-issues/45). */
  readonly tree: ReadBackTree;
  readonly nodes: readonly { name: string; attributes: Record<string, string> }[];
  readonly edges: readonly { tail: string; head: string; attributes: Record<string, string> }[];
  readonly subgraphs: readonly { name: string; parent: string | null; attributes: Record<string, string> }[];
}

function record(attributes: Iterable<AttributeView>): Record<string, string> {
  return Object.fromEntries([...attributes].map((attribute) => [attribute.key, attribute.value]));
}

/** The tree of a parsed graph. A subgraph of the model lists the nodes of the subgraphs inside it too. */
function treeOf(graph: Graph): ReadBackTree {
  const clusters = Object.fromEntries([...graph.subgraphs].map(([name, subgraph]) => [name, treeOf(subgraph)]));
  const below = new Set([...graph.subgraphs.values()].flatMap((subgraph) => [...subgraph.nodes.keys()]));
  return { nodes: [...graph.nodes.keys()].filter((name) => !below.has(name)), clusters };
}

/** Reads xdot text back with dot-engine's `parse` and `readGraph`. */
export function readBack(text: string): ReadBack {
  const parsed = parse(text);
  const reader = readGraph(parsed);
  const nodes = [...reader.nodes()].map((node) => ({ name: node.name, attributes: record(node.attributes()) }));
  const subgraphs = [...reader.subgraphs()];
  return {
    graph: record(reader.attributes()),
    tree: treeOf(parsed),
    nodes,
    edges: [...reader.edges()].map((edge) => ({
      tail: nodes[edge.tail]!.name,
      head: nodes[edge.head]!.name,
      attributes: record(edge.attributes()),
    })),
    subgraphs: subgraphs.map((subgraph) => ({
      name: subgraph.name,
      parent: subgraph.parent === null ? null : subgraphs[subgraph.parent]!.name,
      attributes: record(subgraph.attributes()),
    })),
  };
}

/**
 * How many nodes dot-engine reads from xdot text, and for how many it finds a position. A viewer shows a file
 * without laying it out when the two are equal: dot-explorer opens it as `ready`, and as `needs-layout` otherwise.
 */
export function positionedNodes(text: string): { nodes: number; positioned: number } {
  const nodes = [...readGraph(parse(text)).nodes()];
  return { nodes: nodes.length, positioned: nodes.filter((node) => node.position() !== null).length };
}
