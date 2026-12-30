/**
 * The xdot picture of a diagram whose maker answers one text block (ADR-004, decision 1; #429): what
 * `titled-text-block-export.ts` draws into the SVG backend, drawn into any other, with the boxes and names of what
 * it drew.
 *
 * The boxes are not computed here. The pass that draws an element says where (`klimt/drawing/element-mark.ts`), so a
 * recording of the drawing has every box where the SVG has the element: inside a composite state, a concurrent
 * region, a mainframe or under a warning banner alike. The tree of the elements is the diagram's own
 * (`Entity#getParentContainer`).
 *
 * Upstream PlantUML has no such output.
 */
import type { Entity } from '../abel/Entity.js';
import type { Link } from '../abel/Link.js';
import { marginedDimension, type DocumentMargin } from '../document-margin.js';
import type { ConnectorMark } from '../klimt/drawing/element-mark.js';
import { driverBounderFor } from '../klimt/drawing/ink-walk.js';
import { replay, type DisplayList } from '../klimt/drawing/xdot/display-list.js';
import { UGraphicRecorder } from '../klimt/drawing/xdot/u-graphic-recorder.js';
import type { ClockwiseTopRightBottomLeft } from '../klimt/geom/ClockwiseTopRightBottomLeft.js';
import { UTranslate } from '../klimt/UTranslate.js';
import type { CutLink } from '../objectdiagram/AbstractClassOrObjectDiagram.js';
import type { LineLocation } from '../tim/LineLocation.js';
import { TopLineLocation } from '../tim/TopLineLocation.js';
import {
  calculateBackColor,
  drawTitledBlock,
  muteColorMapper,
  titledBlockOf,
  type TitledExportDiagram,
  type TitledExportInput,
} from '../titled-text-block-export.js';
import { elementAttributes, linkAttributes, type AttributeContext, type ElementFacts } from './xdot-attributes.js';
import type { XdotElement, XdotLink, XdotLinkEnds, XdotPicture } from './xdot-picture.js';

/** What the picture reads of the diagram besides its export. */
export interface TitledXdotDiagram extends TitledExportDiagram {
  leafs(): readonly Entity[];
  groups(): readonly Entity[];
}

/**
 * The links of the source, read before the layout: the driver takes the links inside a composite that no link
 * crosses out of the diagram (`abel/Entity.java:405-407`), and the pass of that composite still draws them.
 */
export interface TitledXdotLinks {
  readonly links: readonly Link[];
}

/** A laid-out diagram with what the xdot picture reads of it. */
export type TitledXdotInput = TitledExportInput<TitledXdotDiagram> & TitledXdotLinks;

/** What an engine says of one of its elements: the author's word for it, and what it shows under its name. */
export type ElementFactsOf = (entity: Entity) => Pick<
  ElementFacts,
  'type' | 'description' | 'fields' | 'methods' | 'generic'
> &
  // Where the entity itself does not hold them.
  Partial<Pick<ElementFacts, 'display' | 'position'>>;

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** What a recording says of the layout: the box of each element that was drawn, and the path of each note's link. */
interface Placed {
  readonly boxes: ReadonlyMap<string, Box>;
  readonly connectors: ReadonlyMap<string, ConnectorMark>;
  /** The links that are drawn in no group, which would name their ends (`link-part.ts#startLink`). */
  readonly ungrouped: ReadonlySet<string>;
}

function placedOf(list: DisplayList): Placed {
  const boxes = new Map<string, Box>();
  const connectors = new Map<string, ConnectorMark>();
  const ungrouped = new Set<string>();
  for (const entry of list) {
    if (entry.op === 'startElement') {
      const { uid, x, y, width, height } = entry;
      boxes.set(uid, { x, y, width, height });
    } else if (entry.op === 'connector') connectors.set(entry.mark.uid, entry.mark);
    else if (entry.op === 'startLink') ungrouped.add(entry.uid);
  }
  return { boxes, connectors, ungrouped };
}

/** `ent0012` and `lnk12` are 12: the tick each constructor draws its uid from. @see abel/Entity.java:170-173 */
function creationOrderOf(element: { getUid(): string }): number {
  return Number(element.getUid().slice(UID_PREFIX_LENGTH));
}

/** `ent` and `lnk`. */
const UID_PREFIX_LENGTH = 3;

const byCreation = (a: { getUid(): string }, b: { getUid(): string }): number =>
  creationOrderOf(a) - creationOrderOf(b);

/**
 * The position of a line in the caller's document, from 0. A line that a procedure or an include added stands at
 * the top line that called for it (`tim/TopLineLocation.ts`).
 */
function positionOf(location: LineLocation | undefined): number | undefined {
  if (location instanceof TopLineLocation && !location.isTopLine()) return location.getTopLinePosition();
  return location?.getPosition();
}

/** The uid of the nearest container of `entity` that is drawn; undefined at the top of the page. */
function drawnParentOf(entity: Entity, boxes: Placed['boxes']): string | undefined {
  for (let parent = entity.getParentContainer(); parent !== undefined; parent = parent.getParentContainer())
    if (boxes.has(parent.getUid())) return parent.getUid();
  return undefined;
}

/** What the elements of a diagram are read with. */
interface Reading {
  readonly boxes: Placed['boxes'];
  readonly factsOf: ElementFactsOf;
  readonly ctx: AttributeContext;
  /** The link that was cut at each association point, by the uid of the point. */
  readonly cutAt: ReadonlyMap<string, CutLink>;
  /** The drawn entities inside each drawn container, by its uid; those of the page under `undefined`. */
  readonly inside: ReadonlyMap<string | undefined, readonly Entity[]>;
}

const pathOf = (entity: Entity): string => entity.getQuark().toStringPoint();

/**
 * The point of an association class: no element, but the place its line ends at. It is an anchor that has the
 * name the author gives the association, `(A, B)` (ADR-004, decision 3: an anchor never has an internal name).
 */
function associationAnchor(point: Entity, { halves }: CutLink, reading: Reading): XdotElement {
  const uid = point.getUid();
  const path = `(${pathOf(halves[0].getEntity1())}, ${pathOf(halves[1].getEntity2())})`;
  const box = reading.boxes.get(uid)!;
  return { uid, path, ...box, order: creationOrderOf(point), attributes: {}, children: [], anchor: true };
}

function elementOf(entity: Entity, reading: Reading): XdotElement {
  const uid = entity.getUid();
  const cut = reading.cutAt.get(uid);
  if (cut !== undefined) return associationAnchor(entity, cut, reading);
  const facts = {
    display: entity.getDisplay(),
    position: positionOf(entity.getLocation()),
    ...reading.factsOf(entity),
  };
  return {
    uid,
    path: pathOf(entity),
    ...reading.boxes.get(uid)!,
    order: creationOrderOf(entity),
    attributes: elementAttributes(entity, facts, reading.ctx),
    children: elementsIn(uid, reading),
  };
}

function elementsIn(container: string | undefined, reading: Reading): XdotElement[] {
  return (reading.inside.get(container) ?? []).map((entity) => elementOf(entity, reading));
}

/** The drawn elements of `diagram`, each inside the nearest container that is drawn too, in the order they were made. */
function elementsOf(diagram: RecordedSource['diagram'], reading: Omit<Reading, 'inside'>): XdotElement[] {
  const inside = new Map<string | undefined, Entity[]>();
  const drawn = [...diagram.leafs(), ...diagram.groups()].filter((entity) => reading.boxes.has(entity.getUid()));
  for (const entity of drawn.sort(byCreation)) {
    const container = drawnParentOf(entity, reading.boxes);
    inside.set(container, [...(inside.get(container) ?? []), entity]);
  }
  return elementsIn(undefined, { ...reading, inside });
}

/** The link of a note that draws it itself, where the layout solved its path. */
function connectorOf(mark: ConnectorMark | undefined): Pick<XdotLink, 'connector'> {
  if (mark === undefined || mark.points.length === 0) return {};
  const { tail, head, points } = mark;
  return { connector: { tail, head, points } };
}

/** What the links of a diagram are read with. */
interface LinkReading {
  readonly placed: Placed;
  readonly ctx: AttributeContext;
  readonly cuts: readonly CutLink[];
  readonly positionOfLink: (link: Link) => number | undefined;
}

function endsOf(link: Link): XdotLinkEnds {
  return { tail: link.getEntity1().getUid(), head: link.getEntity2().getUid() };
}

/** The second half of a link that was cut, with its ends where its drawing does not name them. */
function secondHalfOf(cut: CutLink, { ungrouped }: Placed): Pick<XdotLink, 'also' | 'alsoEnds'> {
  const half = cut.halves[1];
  const also = [half.getUid()];
  return ungrouped.has(half.getUid()) ? { also, alsoEnds: [endsOf(half)] } : { also };
}

/**
 * The links in the order the source makes them: the layout draws them in another order. A link that an
 * association class cut in two is one link, drawn in both halves, and says what the author's link said.
 */
function linksOf(links: readonly Link[], { placed, ctx, cuts, positionOfLink }: LinkReading): XdotLink[] {
  const cutOf = new Map(cuts.map((cut) => [cut.halves[0].getUid(), cut]));
  const secondHalves = new Set(cuts.map((cut) => cut.halves[1].getUid()));
  const written = links.filter((link) => !secondHalves.has(link.getUid())).sort(byCreation);
  return written.map((link) => {
    const cut = cutOf.get(link.getUid());
    const said = cut?.link ?? link;
    return {
      uid: link.getUid(),
      ...(placed.ungrouped.has(link.getUid()) ? { ends: endsOf(link) } : {}),
      attributes: linkAttributes(said, positionOfLink(said), ctx),
      ...connectorOf(placed.connectors.get(link.getUid())),
      ...(cut === undefined ? {} : secondHalfOf(cut, placed)),
    };
  });
}

/** What a recording is read with. */
export interface RecordedSource {
  readonly diagram: Pick<TitledXdotDiagram, 'leafs' | 'groups'>;
  /** The links of the source ({@link TitledXdotLinks}). */
  readonly links: readonly Link[];
  readonly factsOf: ElementFactsOf;
  readonly ctx: AttributeContext;
  /** The links that an association class cut in two. */
  readonly cuts?: readonly CutLink[];
  /** The position of the line that made a link, where the link itself does not hold it. */
  readonly positionOfLink?: (link: Link) => number | undefined;
}

/** The elements and the links that `list` drew, each element with the box its pass named. */
export function recordedContent(list: DisplayList, source: RecordedSource): Pick<XdotPicture, 'elements' | 'links'> {
  const { diagram, links, factsOf, ctx, cuts = [] } = source;
  const positionOfLink = source.positionOfLink ?? ((link: Link) => positionOf(link.getLocation()));
  const placed = placedOf(list);
  const cutAt = new Map(cuts.map((cut) => [cut.point.getUid(), cut]));
  return {
    elements: elementsOf(diagram, { boxes: placed.boxes, factsOf, ctx, cutAt }),
    links: linksOf(links, { placed, ctx, cuts, positionOfLink }),
  };
}

function marginOf(margin: ClockwiseTopRightBottomLeft): DocumentMargin {
  return { top: margin.getTop(), right: margin.getRight(), bottom: margin.getBottom(), left: margin.getLeft() };
}

/**
 * The xdot picture of the diagram of `input`. `cuts` are the links that an association class cut in two, for an
 * engine that has them. It always hands over its block: `xdot-page.ts` puts the page parts,
 * the margin and the border of the page around it, as `core/TextBlockExporter` and the chrome do for the SVG.
 * `scale` changes nothing in xdot, where a viewer zooms.
 *
 * The block is drawn once, here, and `draw` repeats that recording: a `SvekResult` moves a composite onto its entry
 * and exit points every time it is walked (`svek/Cluster.java:342`), so a second draw would not show what the first
 * did, nor what the SVG shows after the same walks (`titled-text-block-export.ts#titledBlockOf`).
 */
export function titledXdotPicture(
  input: TitledXdotInput,
  factsOf: ElementFactsOf,
  cuts: readonly CutLink[] = [],
): XdotPicture {
  const { diagram, measurer } = input;
  const block = titledBlockOf(input);
  const margin = marginOf(block.margin);
  const option = { backcolor: calculateBackColor(diagram), colorMapper: muteColorMapper(diagram) };

  const recorder = UGraphicRecorder.build(option, driverBounderFor(measurer), measurer);
  drawTitledBlock(recorder.apply(new UTranslate(margin.left, margin.top)), diagram, block.textBlock);
  const list = recorder.getDisplayList();
  const ctx: AttributeContext = { skin: diagram.getSkinParam(), mapper: option.colorMapper, measurer };
  const size = { width: block.dim.getWidth(), height: block.dim.getHeight() };
  const frame = block.frame === undefined ? {} : { ink: block.frame.frameInk, extent: block.frame.frameExtent };
  return {
    ...marginedDimension(size, margin),
    option,
    draw: (ug) => replay(list, ug, ug.getTranslate()),
    ...recordedContent(list, { diagram, links: input.links, factsOf, ctx, cuts }),
    block: { ...size, margin, diagramType: diagram.getDiagramType(), ...frame },
  };
}
