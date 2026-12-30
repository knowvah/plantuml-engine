/**
 * An activity diagram as an xdot picture (ADR-004, #446): the page as the SVG export draws it, with what the graph
 * needs to be read from it.
 *
 * The engine has no entities and no links: it lays tiles out and draws them, and its SVG has no groups, as the
 * jar's has none (`Swimlanes.java:238-264` draws every `Ftile` and every `Snake` on one graphic). So the export
 * reads the graph from the layout, and names the owner of each drawing on a copy of the geometry
 * (`ActivityNodeGeo.xdotOwner`, `ActivityEdgeGeo.xdotLink`) that the same drawing calls then mark for the
 * recording graphic.
 *
 * - A **step** is a node: an action, a diamond, a bar, a start or an end, a connector. Its name is its text, or
 *   what it is where it shows none. The texts beside a diamond are drawn with it.
 * - A **note** is a node of type `note`. Where its outline has a tip that points at a step, the two are linked: the
 *   link has a route and no drawing of its own, as the link of a note has in the other engines.
 * - A **partition** is a cluster around what stands inside its frame, and a **swimlane** a cluster of its steps.
 * - An **arrow** is an edge from the step it leaves to the step it leads to. The layout keeps the points of an
 *   arrow and not its ends (upstream's `Connection` names two `Ftile`s, `Connection.java:43-45`, which may be whole
 *   branches), and draws the ways of an `if` or a loop in pieces that join (`activity-xdot-flows.ts`, #455). A
 *   piece that several ways share is drawn with one of them. What leads to no step is drawn on the page.
 *
 * Upstream PlantUML has no such output.
 */
import { marginedDimension } from '../../core/document-margin.js';
import { muteColorMapper } from '../../core/klimt/color/ColorMapper.js';
import { Display } from '../../core/klimt/creole/Display.js';
import { driverBounderFor, runInkWalk } from '../../core/klimt/drawing/ink-walk.js';
import { stringBounderOf } from '../../core/klimt/drawing/svg/u-graphic-svg.js';
import { lineTo } from '../../core/klimt/drawing/xdot/xdot-geometry.js';
import { UGraphicDelegator } from '../../core/klimt/drawing/UGraphicDelegator.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import type { FontConfiguration } from '../../core/klimt/shape/UText.js';
import type { UChange } from '../../core/klimt/UChange.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { warningBannerOver } from '../../core/skinparam-warnings.js';
import type { Theme } from '../../core/theme.js';
import { plainText, withoutEmpty } from '../../core/xdot-export/xdot-attributes.js';
import { movedElements, movedLinks } from '../../core/xdot-export/xdot-page.js';
import type { XdotElement, XdotLink, XdotPicture } from '../../core/xdot-export/xdot-picture.js';
import { SAME_POINT } from '../../core/xdot-export/xdot-route.js';
import { withActivityDocumentArrow } from './activity-diamond-theme.js';
import type { ActivityEdgeGeo, ActivityGeometry, ActivityNodeGeo, SwimlaneGeo } from './activity-geometry.types.js';
import { activityDocumentMargin } from './activity-layout-constants.js';
import { drawnUrlOf } from './activity-node-urls.js';
import { laneBox } from './activity-renderer-swimlanes.js';
import { gotoJumpsOf } from './activity-renderer-terminals.js';
import { flowsOf, type Flow, type FlowPiece } from './activity-xdot-flows.js';
import { activitySkinSimple } from './activity-text-sheet.js';
import { activityStringBounder } from './activity-ug.js';
import type { ActivityPluginGeometry } from './index.js';
import {
  DIAGRAM_TYPE_ACTIVITY,
  activityDrawTheme,
  drawActivityBody,
  hasSwimlaneChrome,
  preChromeDims,
} from './renderer.js';

/** The `type` of an arrow, of a swimlane, and of each kind of node that the layout makes. */
const TYPE_FLOW = 'flow';
const TYPE_SWIMLANE = 'swimlane';
/** What the link of a note says in the other engines: a line with no arrow (`xdot-attributes.ts#linkAttributes`). */
const NOTE_LINK = { type: 'association', dir: 'none' } as const;
const NODE_TYPE: Readonly<Record<string, string>> = {
  start: 'start',
  stop: 'stop',
  end: 'end',
  action: 'activity',
  'if-split': 'branch',
  'while-header': 'branch',
  'repeat-cond': 'branch',
  'if-merge': 'merge',
  'repeat-start': 'merge',
  'fork-bar': 'bar',
  'join-bar': 'bar',
  'split-bar': 'bar',
  'split-join-bar': 'bar',
  spot: 'connector',
  note: 'note',
  partition: 'partition',
  group: 'group',
};

/** The name of a node that shows no text: the word the author wrote for it, or what it is. */
const UNNAMED: Readonly<Record<string, string>> = {
  action: 'activity',
  'if-split': 'if',
  'while-header': 'while',
  'repeat-cond': 'repeat while',
  'if-merge': 'merge',
  'repeat-start': 'repeat',
  'fork-bar': 'fork',
  'join-bar': 'join',
  'split-bar': 'split',
  'split-join-bar': 'join',
  spot: 'connector',
};

/** A frame around other nodes. */
const CONTAINERS: ReadonlySet<string> = new Set(['partition', 'group']);
/** A node that an arrow can end at: every node but a frame and a note. */
const isStep = (node: ActivityNodeGeo): boolean =>
  Object.hasOwn(NODE_TYPE, node.kind) && node.kind !== 'note' && !CONTAINERS.has(node.kind);
/** The diamonds, and the texts that one draws beside itself and inside (`vertical/FtileDiamondInside.java:84-105`). */
const DIAMONDS: ReadonlySet<string> = new Set(['if-split', 'while-header', 'repeat-cond', 'if-merge', 'repeat-start']);
const DIAMOND_TEXTS: ReadonlySet<string> = new Set(['if-label', 'if-own-label']);

/** The prefix of the uid of a swimlane, an arrow and the link of a note: a node's is its layout id, a kind and a number. */
const LANE_UID = 'swimlane:';
const ARROW_UID = 'arrow:';
const NOTE_LINK_UID = 'note-link:';

/** The font a text is read in: `plainText` reads the words and not their size. */
const TEXT_FONT: FontConfiguration = { family: 'SansSerif', size: 14, color: null, styles: new Set() };

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

/** How far a point is from a box; 0 inside it and on its border. */
function distance({ x, y }: Point, box: Box): number {
  return Math.hypot(Math.max(box.x - x, 0, x - box.x - box.width), Math.max(box.y - y, 0, y - box.y - box.height));
}

/** Whether `inner` stands inside `outer`. */
function contains(outer: Box, inner: Box): boolean {
  return (
    inner.x >= outer.x - SAME_POINT &&
    inner.y >= outer.y - SAME_POINT &&
    inner.x + inner.width <= outer.x + outer.width + SAME_POINT &&
    inner.y + inner.height <= outer.y + outer.height + SAME_POINT
  );
}

/**
 * The uid of the element each node is drawn with, by its place in the layout's list. A node the graph has is its
 * own, and so is a later drawing of the same node: a `switch` across swimlanes draws a step once in each lane.
 * A text of a diamond belongs to the diamond the layout made last: each walker makes a diamond and then its texts
 * (`layout/diamond-labels.ts`). Anything else is drawn on the page: a label and a goto draw nothing
 * (`FtileEmpty.java:84-85`).
 */
function ownersOf(nodes: readonly ActivityNodeGeo[]): (string | undefined)[] {
  let diamond: string | undefined;
  return nodes.map((node) => {
    if (DIAMONDS.has(node.kind)) diamond = node.id;
    if (Object.hasOwn(NODE_TYPE, node.kind)) return node.id;
    return DIAMOND_TEXTS.has(node.kind) ? diamond : undefined;
  });
}

/** What the texts of a diagram are read with. */
export interface ActivityTexts {
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
}

/** A label as the words it shows, without its markup. */
function wordsOf(label: string | undefined, { theme, measurer }: ActivityTexts): string {
  if (label === undefined || label === '') return '';
  return plainText(Display.create(label.split('\n')), { skin: activitySkinSimple(TEXT_FONT, theme), measurer });
}

/** A node of the layout as an element, where it is in the layout. A note is named `note`, whatever it says. */
function elementOf(
  node: ActivityNodeGeo,
  order: number,
  texts: ActivityTexts,
): XdotElement & { children: XdotElement[] } {
  const label = wordsOf(node.label, texts);
  const url = drawnUrlOf(node.url, texts.theme);
  const attributes = withoutEmpty({
    label,
    type: NODE_TYPE[node.kind],
    stereotype: node.stereotype,
    URL: url?.url,
    tooltip: url?.tooltip,
  });
  const named = node.kind === 'note' || label === '' ? (UNNAMED[node.kind] ?? node.kind) : label;
  const { x, y, width, height } = node;
  return { uid: node.id, path: named, x, y, width, height, order, attributes, children: [] };
}

type Element = ReturnType<typeof elementOf>;

/** The frame a node stands in: the innermost of those around it. A frame of the same box is not around it. */
function frameOf(element: Element, frames: readonly Element[]): Element | undefined {
  let found: Element | undefined;
  for (const frame of frames) {
    if (!contains(frame, element) || contains(element, frame)) continue;
    if (found === undefined || contains(found, frame)) found = frame;
  }
  return found;
}

/** A swimlane as a cluster of `children`. */
function laneOf(
  lane: SwimlaneGeo,
  geo: ActivityGeometry,
  order: number,
  texts: ActivityTexts,
  children: Element[],
): Element {
  const label = wordsOf(lane.display ?? lane.name, texts);
  const box = laneBox(lane, geo);
  const attributes = withoutEmpty({ label, type: TYPE_SWIMLANE });
  return {
    uid: `${LANE_UID}${lane.name}`,
    path: label === '' ? lane.name : label,
    ...box,
    order,
    attributes,
    children,
  };
}

/** Each node of the layout once, as the layout made it first, the frames with what stands inside them. */
function framedElements(geo: ActivityGeometry, texts: ActivityTexts): Element[] {
  const first = new Map<string, Element>();
  geo.nodes.forEach((node, index) => {
    if (Object.hasOwn(NODE_TYPE, node.kind) && !first.has(node.id)) first.set(node.id, elementOf(node, index, texts));
  });
  const all = [...first.values()];
  const frames = all.filter((element) => CONTAINERS.has(geo.nodes[element.order]!.kind));
  const roots: Element[] = [];
  for (const element of all) (frameOf(element, frames)?.children ?? roots).push(element);
  return roots;
}

/** The elements of a layout, outermost first: the swimlanes where they are drawn, each with what is in it. */
function elementsOf(geo: ActivityGeometry, texts: ActivityTexts): Element[] {
  const roots = framedElements(geo, texts);
  if (!hasSwimlaneChrome(geo)) return roots;
  const byLane = new Map<string, Element[]>(geo.swimlanes.map((lane) => [lane.name, []]));
  const free: Element[] = [];
  for (const root of roots) (byLane.get(geo.nodes[root.order]!.swimlane ?? '') ?? free).push(root);
  const clusters = geo.swimlanes.map((lane, index) =>
    laneOf(lane, geo, geo.nodes.length + index, texts, byLane.get(lane.name)!),
  );
  return [...clusters, ...free];
}

/**
 * The step an end of an arrow touches: the one whose box the point is on. Two steps that both hold the point name
 * no end. The layout computes an end from the box it leaves, so the two differ by rounding at most.
 */
function stepAt(point: Point, steps: readonly ActivityNodeGeo[]): string | undefined {
  const ids = new Set(steps.filter((step) => distance(point, step) <= SAME_POINT).map((step) => step.id));
  return ids.size === 1 ? [...ids][0] : undefined;
}

/** One arrow of the layout, or the jump line of a `goto`. */
interface Arrow extends FlowPiece {
  /** Its place in the layout's list, or the id of the `goto`. */
  readonly name: string;
  readonly label?: string | undefined;
}

/** The arrows of a layout as edges, and the edge that each of its pieces is drawn with. */
interface ArrowLinks {
  readonly links: readonly XdotLink[];
  /** The uid of the link, by the name of the {@link Arrow}. */
  readonly owners: ReadonlyMap<string, string>;
}

/**
 * The arrows of a layout, with the step at each end, or the note where no step is there, and then the jump lines,
 * which end at a label: a point on the arrow into the step that the label is before. Swimlanes draw no jump line
 * (`Swimlanes.java:251-258`).
 */
function arrowsOf(geo: ActivityGeometry): Arrow[] {
  const steps = geo.nodes.filter(isStep);
  const notes = geo.nodes.filter((node) => node.kind === 'note');
  const at = (point: Point): string | undefined => stepAt(point, steps) ?? stepAt(point, notes);
  const arrows = geo.edges.flatMap((edge, place): Arrow[] => {
    if (edge.points.length < 2) return [];
    const [tail, head] = [at(edge.points[0]!), at(edge.points.at(-1)!)];
    // `ConnectionHline`: the only line without a tip that upstream never merges (`FtileIfLongHorizontal.java:507`).
    const gathers = edge.arrowhead === false && edge.mergeable === 'NONE';
    const ends = { ...(tail === undefined ? {} : { tail }), ...(head === undefined ? {} : { head }) };
    return [{ name: String(place), points: edge.points, label: edge.label, gathers, ...ends }];
  });
  if (hasSwimlaneChrome(geo)) return arrows;
  const jumps = [...gotoJumpsOf(geo.nodes)].map(([{ id }, points]) => ({ name: id, points, gathers: false }));
  return [...arrows, ...jumps];
}

/** The points of a way as one curve of straight lines. */
function curveOf([first, ...rest]: Flow['points']): number[] {
  const curve = [first!.x, first!.y];
  for (const { x, y } of rest) lineTo(curve, x, y);
  return curve;
}

/**
 * The flow each piece is drawn with, by the place of both. A piece is drawn once, with the shortest way that passes
 * it: an arrow between two steps is always its own, though a `break` may join it.
 */
function drawnWith(flows: readonly Flow[]): Map<number, number> {
  const drawn = new Map<number, number>();
  const shortestFirst = [...flows.keys()].sort((a, b) => flows[a]!.pieces.length - flows[b]!.pieces.length);
  for (const flow of shortestFirst) {
    for (const piece of flows[flow]!.pieces) if (!drawn.has(piece)) drawn.set(piece, flow);
  }
  return drawn;
}

/**
 * An edge for each way from a step to a step. Its label is the text of the pieces it is drawn with. A way that has
 * none left to it states its route alone, as the link of a note does.
 */
function arrowLinksOf(geo: ActivityGeometry, texts: ActivityTexts): ArrowLinks {
  const arrows = arrowsOf(geo);
  const flows = flowsOf(arrows);
  const drawn = drawnWith(flows);
  const uids = flows.map((flow) => `${ARROW_UID}${flow.pieces.map((piece) => arrows[piece]!.name).join('+')}`);
  const links = flows.map(({ tail, head, pieces, points }, flow): XdotLink => {
    const own = [...new Set(pieces)].filter((piece) => drawn.get(piece) === flow);
    const words = own.flatMap((piece) => wordsOf(arrows[piece]!.label, texts) || []);
    const said = { uid: uids[flow]!, attributes: withoutEmpty({ label: words.join('\n'), type: TYPE_FLOW }) };
    if (own.length === 0) return { ...said, connector: { tail, head, points: curveOf(points) } };
    return { ...said, ends: { tail, head }, ...(pieces.length === 1 ? {} : { route: curveOf(points) }) };
  });
  return { links, owners: new Map([...drawn].map(([piece, flow]) => [arrows[piece]!.name, uids[flow]!])) };
}

/**
 * The link of each note whose tip is on a step, from the step to the note. `FtileWithNoteOpale#drawU` gives the
 * note's outline a tip beside its tile (`vcompact/FtileWithNoteOpale.java:208-218`), and the note draws it; the
 * link states the line from the tip to the border of the note as its route. A note of several
 * (`FtileWithNotes`) has no tip, and a tip beside a whole branch is on no step.
 */
function noteLinksOf(geo: ActivityGeometry): XdotLink[] {
  const steps = geo.nodes.filter(isStep);
  const seen = new Set<string>();
  return geo.nodes.flatMap((note) => {
    if (note.kind !== 'note' || note.spikeTip === undefined || seen.has(note.id)) return [];
    seen.add(note.id);
    const { x, y } = note.spikeTip;
    const step = stepAt(note.spikeTip, steps);
    if (step === undefined) return [];
    const points = [x, y];
    lineTo(points, clamp(x, note.x, note.x + note.width), clamp(y, note.y, note.y + note.height));
    const connector = { tail: step, head: note.id, points };
    return [{ uid: `${NOTE_LINK_UID}${note.id}`, attributes: withoutEmpty(NOTE_LINK), connector }];
  });
}

const clamp = (value: number, low: number, high: number): number => Math.min(Math.max(value, low), high);

/** The layout with the owner of each drawing named, for the drawing calls to mark. */
function ownedGeometry(geo: ActivityGeometry, arrows: ArrowLinks['owners']): ActivityGeometry {
  const owners = ownersOf(geo.nodes);
  const owned = <T extends object>(item: T, key: string, uid: string | undefined): T =>
    uid === undefined ? item : { ...item, [key]: uid };
  return {
    ...geo,
    nodes: geo.nodes.map((node, index) =>
      owned(owned(node, 'xdotOwner', owners[index]), 'xdotLink', arrows.get(node.id)),
    ),
    edges: geo.edges.map((edge: ActivityEdgeGeo, index) => owned(edge, 'xdotLink', arrows.get(String(index)))),
    swimlanes: geo.swimlanes.map((lane) => owned(lane, 'xdotOwner', `${LANE_UID}${lane.name}`)),
  };
}

/** What the export reads from a layout: its copy with the owners named, the elements and the links. */
export interface ActivityGraphReading {
  readonly geo: ActivityGeometry;
  readonly elements: readonly XdotElement[];
  readonly links: readonly XdotLink[];
}

/** The graph of a layout, with every element where the layout has it. */
export function readActivityGraph(geo: ActivityGeometry, texts: ActivityTexts): ActivityGraphReading {
  const { links, owners } = arrowLinksOf(geo, texts);
  return {
    geo: ownedGeometry(geo, owners),
    elements: elementsOf(geo, texts),
    links: [...links, ...noteLinksOf(geo)],
  };
}

/**
 * A graphic that measures as the activity SVG graphic does, so that a text block lays its runs out the same on
 * the recording graphic (`activity-ug.ts#activityStringBounder`).
 */
class ActivityMeasuredGraphic extends UGraphicDelegator {
  constructor(
    ug: UGraphic,
    private readonly bounder: StringBounder,
  ) {
    super(ug);
  }

  apply(change: UChange): UGraphic {
    return new ActivityMeasuredGraphic(this.getUg().apply(change), this.bounder);
  }

  override getStringBounder(): StringBounder {
    return this.bounder;
  }
}

/** The diagram without its document margin, under its warning banner where it has one. */
function blockOf(
  plugin: ActivityPluginGeometry,
  geo: ActivityGeometry,
  theme: Theme,
): ReturnType<typeof warningBannerOver> {
  // The layout baked its margin into every coordinate (`canvas-origin.ts`).
  const baked = plugin.margin;
  const bounder = activityStringBounder(theme);
  const body = {
    ...preChromeDims(geo, theme),
    draw(ug: UGraphic): void {
      const inner = ug.apply(new UTranslate(-baked.left, -baked.top));
      drawActivityBody(new ActivityMeasuredGraphic(inner, bounder), geo, theme);
    },
  };
  if (plugin.warnings.length === 0) return { ...body, originalY: 0 };
  const banner = stringBounderOf(driverBounderFor(plugin.measurer), plugin.measurer);
  return warningBannerOver(body, plugin.warnings, banner, false);
}

/**
 * The page of an activity diagram as a picture. The core export draws the page parts around its block
 * (`xdot-page.ts`), inside the margin of the theme.
 */
export function activityXdotPicture(
  plugin: ActivityPluginGeometry,
  skinTheme: Theme,
  measurer: StringMeasurer,
): XdotPicture {
  const theme = activityDrawTheme(plugin.geo, withActivityDocumentArrow(skinTheme));
  const { geo, elements, links } = readActivityGraph(plugin.geo, { theme, measurer });
  const block = blockOf(plugin, geo, theme);
  const margin = activityDocumentMargin(skinTheme);
  const shift = { dx: margin.left - plugin.margin.left, dy: margin.top - plugin.margin.top + block.originalY };
  const { width, height } = block;
  const walked = runInkWalk((ug) => block.draw(ug), driverBounderFor(measurer), measurer);
  const ink = { minX: walked.getMinX(), minY: walked.getMinY(), maxX: walked.getMaxX(), maxY: walked.getMaxY() };
  return {
    ...marginedDimension(block, margin),
    option: {
      backcolor: skinTheme.colors.backgroundGradient ?? skinTheme.colors.background,
      colorMapper: muteColorMapper(skinTheme),
    },
    draw: (ug) => block.draw(ug.apply(new UTranslate(margin.left, margin.top))),
    elements: movedElements(elements, shift.dx, shift.dy),
    links: movedLinks(links, shift.dx, shift.dy),
    block: { width, height, margin, diagramType: DIAGRAM_TYPE_ACTIVITY, ink },
  };
}
