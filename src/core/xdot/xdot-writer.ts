/**
 * The xdot writer: plain data in, xdot text out (ADR-004, #418). It knows nothing about PlantUML.
 *
 * The text is a DOT file as `dot -Txdot` writes one: a graph with `bb` and `xdotversion`, clusters as
 * `subgraph`s with `bb`, nodes with `pos`, `width` and `height`, edges with `pos`, and the `_draw_` family
 * of attributes that says what to draw. A viewer needs no layout to show it.
 *
 * Upstream PlantUML has no such output; the format is graphviz's.
 * @see https://graphviz.org/docs/outputs/canon/#xdot
 */
import { writeSteps } from './xdot-steps.js';
import { XdotValueError, dotKey, dotString, finite, flippedPoints, xdotInches, xdotNumber } from './xdot-text.js';
import type { XdotAttributes, XdotCluster, XdotEdge, XdotGraph, XdotNode, XdotStep } from './xdot-types.js';

/** The version graphviz writes by default. @see ~/git/graphviz/plugin/core/gvrender_core_dot.c:46 */
const XDOT_VERSION = '1.7';

const INDENT = '  ';

/** A box of the SVG frame: its top left corner and its size. */
interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Drawing attributes by name, such as `_draw_`. */
type Drawings = Readonly<Record<string, readonly XdotStep[]>>;

/**
 * Runs `body`, and names `what` in the message of an {@link XdotValueError} it throws. A value's own
 * message says what is wrong with it; only the writer knows which element it belongs to.
 */
function within<T>(what: string, body: () => T): T {
  try {
    return body();
  } catch (error) {
    if (!(error instanceof XdotValueError)) throw error;
    throw new XdotValueError(`xdot writer: ${what}: ${error.message}`, { cause: error });
  }
}

/** `[key="value", ...]`. */
function attributeList(attributes: XdotAttributes): string {
  const entries = Object.entries(attributes).map(([key, value]) => `${dotKey(key)}=${dotString(value)}`);
  return `[${entries.join(', ')}]`;
}

/** The written value of each drawing. An empty one is left out unless `keepEmpty`. */
function drawn(drawings: Drawings, pageHeight: number, keepEmpty: boolean): Record<string, string> {
  const written: Record<string, string> = {};
  for (const [key, steps] of Object.entries(drawings)) {
    if (steps.length > 0 || keepEmpty) written[key] = writeSteps(steps, pageHeight);
  }
  return written;
}

/** `bb`: the lower left and the upper right corner, with y up. */
function boundingBox(box: Box, pageHeight: number): string {
  const [x, y, width, height] = [finite(box.x), finite(box.y), finite(box.width), finite(box.height)];
  return [x, pageHeight - (y + height), x + width, pageHeight - y].map(xdotNumber).join(',');
}

function nodeLine(node: XdotNode, pageHeight: number, indent: string): string {
  return within(`node ${JSON.stringify(node.name)}`, () => {
    const [x, y, width, height] = [finite(node.x), finite(node.y), finite(node.width), finite(node.height)];
    const attributes = {
      ...node.attributes,
      pos: `${xdotNumber(x + width / 2)},${xdotNumber(pageHeight - (y + height / 2))}`,
      width: xdotInches(width),
      height: xdotInches(height),
      ...drawn({ _draw_: node.draw, _ldraw_: node.label }, pageHeight, false),
    };
    return `${indent}${dotString(node.name)} ${attributeList(attributes)};`;
  });
}

/** Where the lines of a cluster go, and what the cluster takes over. */
interface ClusterPlace {
  readonly indent: string;
  readonly lines: string[];
  /** The names of the attributes that the clusters around this one state. */
  readonly inherited: ReadonlySet<string>;
}

/** An empty value for each attribute a cluster would take over and does not state. */
function emptied(cluster: XdotCluster, inherited: ReadonlySet<string>): Record<string, string> {
  const missing = [...inherited].filter((key) => !Object.hasOwn(cluster.attributes, key));
  return Object.fromEntries(missing.map((key) => [key, '']));
}

/**
 * A subgraph takes the attributes of the graph around it: its dictionary views its parent's, and it starts
 * with the values in force there (`~/git/graphviz/lib/cgraph/attr.c:112-116`, `:176-181`). So a cluster always
 * states `_draw_` and `_ldraw_`, as graphviz does, or it would have the page's drawing; and an attribute that
 * a cluster around it states and it does not is written empty, or the stereotype of a package would be that of
 * each package inside it. graphviz's own writer writes an empty value in that case too
 * (`~/git/graphviz/lib/cgraph/write.c:272-280`). The page's attributes are meant for the whole graph and are
 * not emptied.
 */
function clusterLines(cluster: XdotCluster, pageHeight: number, place: ClusterPlace): void {
  const { indent, lines, inherited } = place;
  const inner = indent + INDENT;
  const [open, own] = within(`cluster ${JSON.stringify(cluster.name)}`, () => {
    const attributes = {
      ...cluster.attributes,
      ...emptied(cluster, inherited),
      bb: boundingBox(cluster, pageHeight),
      ...drawn({ _draw_: cluster.draw, _ldraw_: cluster.label }, pageHeight, true),
    };
    return [`${indent}subgraph ${dotString(cluster.name)} {`, `${inner}graph ${attributeList(attributes)};`];
  });
  lines.push(open, own);
  const inside = { indent: inner, lines, inherited: new Set([...inherited, ...Object.keys(cluster.attributes)]) };
  for (const child of cluster.clusters) clusterLines(child, pageHeight, inside);
  for (const node of cluster.nodes) lines.push(nodeLine(node, pageHeight, inner));
  lines.push(`${indent}}`);
}

function edgeLine(edge: XdotEdge, pageHeight: number): string {
  return within(`edge ${JSON.stringify(edge.tail)} -> ${JSON.stringify(edge.head)}`, () => {
    const route = flippedPoints(edge.route, pageHeight).map(([x, y]) => `${x},${y}`);
    const parts = {
      _draw_: edge.draw,
      _hdraw_: edge.headDraw,
      _tdraw_: edge.tailDraw,
      _ldraw_: edge.label,
      _hldraw_: edge.headLabel,
      _tldraw_: edge.tailLabel,
    };
    const attributes = {
      ...edge.attributes,
      ...(route.length > 0 ? { pos: route.join(' ') } : {}),
      ...drawn(parts, pageHeight, false),
    };
    return `${INDENT}${dotString(edge.tail)} -> ${dotString(edge.head)} ${attributeList(attributes)};`;
  });
}

function graphLine(graph: XdotGraph): string {
  return within('graph', () => {
    const page = { x: 0, y: 0, width: graph.width, height: graph.height };
    const attributes = {
      ...graph.attributes,
      bb: boundingBox(page, graph.height),
      xdotversion: XDOT_VERSION,
      ...drawn({ _draw_: graph.draw, _ldraw_: graph.label }, graph.height, false),
    };
    return `${INDENT}graph ${attributeList(attributes)};`;
  });
}

/**
 * Writes one page as xdot text.
 *
 * Clusters come first, each with its own clusters and then its nodes; then the nodes outside any cluster;
 * then the edges. A reader that keeps the order of creation, as dot-engine's `readGraph` does, gives the
 * nodes back in that order.
 *
 * @throws {XdotValueError} if a number is not finite, or a name or a value is a string DOT cannot hold.
 *   The message names the element.
 */
export function writeXdot(graph: XdotGraph): string {
  const lines = ['digraph {', graphLine(graph)];
  const top = { indent: INDENT, lines, inherited: new Set<string>() };
  for (const cluster of graph.clusters) clusterLines(cluster, graph.height, top);
  for (const node of graph.nodes) lines.push(nodeLine(node, graph.height, INDENT));
  for (const edge of graph.edges) lines.push(edgeLine(edge, graph.height));
  lines.push('}', '');
  return lines.join('\n');
}
