/**
 * A sequence diagram as an xdot picture (ADR-004, #444): the page as the SVG export draws it, with what the graph
 * needs to be read from it.
 *
 * - A **participant** is a node, named by its code. Its head, its lifeline and its foot are three groups that
 *   name it (`Participant.java:233-262`), and are drawn with it; its box is the column they stand in.
 * - A **message** is an edge from its sender to its receiver, in the order of the source. Its group names both
 *   (`AbstractMessage.java:319-326`); the edge states them as its ends.
 * - A message from or to the **outside** (`[->`, `->]`) has one participant (`MessageExo.java:73-80`). Its other
 *   end is an anchor at that side of the page, named as the author writes it: `[` or `]`.
 * - A **box** is a cluster around its participants and the boxes inside it.
 * - Everything else is drawn on the page: notes, frames, dividers, references, delays and activation bars.
 *
 * Upstream PlantUML has no such output.
 */
import { muteColorMapper } from '../../core/klimt/color/ColorMapper.js';
import { SEQUENCE_DOCUMENT_MARGIN, marginedDimension } from '../../core/document-margin.js';
import { UGraphicHandwritten } from '../../core/klimt/drawing/hand/UGraphicHandwritten.js';
import { driverBounderFor, runInkWalk } from '../../core/klimt/drawing/ink-walk.js';
import { stringBounderOf } from '../../core/klimt/drawing/svg/u-graphic-svg.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { warningBannerOver } from '../../core/skinparam-warnings.js';
import { Stereotype } from '../../core/stereo/Stereotype.js';
import type { Theme } from '../../core/theme.js';
import { lineOf, placedLines, placedText, textOfLines, withoutEmpty } from '../../core/xdot-export/xdot-attributes.js';
import type { XdotElement, XdotLink, XdotLinkEnds, XdotPicture } from '../../core/xdot-export/xdot-picture.js';
import type { BoxGeo, MessageGeo, ParticipantGeo, SequenceGeometry } from './ast.js';
import { DIAGRAM_TYPE_SEQUENCE, drawSequencePasses } from './renderer.js';
import { exporterPlacement, preChromeDims } from './renderer-document.js';
import { pageThemeOf } from './renderer-ug.js';
import { paginateSequence } from './sequence-page.js';
import type { SequencePluginGeometry } from './sequence-warnings.js';

/** The `type` of a message and of a box; a participant's is its kind (`participant`, `actor`, `database`, …). */
const TYPE_MESSAGE = 'message';
const TYPE_BOX = 'box';

/** The name of a box without a title. */
const UNTITLED_BOX = 'box';

/** The outside of the diagram at each side: the uid of its anchor, and its name, as the author writes it. */
const OUTSIDE = {
  left: { uid: 'sequence-outside-left', path: '[' },
  right: { uid: 'sequence-outside-right', path: ']' },
} as const;
type Side = keyof typeof OUTSIDE;

/** Where a point of the geometry is on the page of the picture. */
interface Shift {
  readonly dx: number;
  readonly dy: number;
}

/** The side a message from or to the outside ends at; undefined for a message between participants. */
function outsideOf(message: MessageGeo): Side | undefined {
  if (message.exoType === undefined) return undefined;
  return message.exoType.endsWith('LEFT') ? 'left' : 'right';
}

/** The ends of a message. One from the outside starts at the anchor of its side, one to the outside ends there. */
function endsOf(message: MessageGeo): XdotLinkEnds {
  const side = outsideOf(message);
  const { participant1, participant2 } = message.group;
  if (side === undefined) return { tail: participant1, head: participant2 };
  const outside = OUTSIDE[side].uid;
  return message.exoType!.startsWith('FROM')
    ? { tail: outside, head: participant2 }
    : { tail: participant1, head: outside };
}

/**
 * Graphviz's `dir`, left out for its default of an arrowhead at the head only. The second dressing of an arrow is
 * at the end it points to (`ArrowConfiguration.java:88-92`).
 */
function dirOf({ arrow }: MessageGeo): string | undefined {
  const atHead = arrow.dressing2.head !== 'NONE';
  const atTail = arrow.dressing1.head !== 'NONE';
  if (atHead) return atTail ? 'both' : undefined;
  return atTail ? 'back' : 'none';
}

function messageOf(message: MessageGeo): XdotLink {
  const texts = message.labelNumber === undefined ? message.labelLines : [message.labelNumber, ...message.labelLines];
  const attributes = withoutEmpty({
    label: placedText(texts),
    type: TYPE_MESSAGE,
    dir: dirOf(message),
    URL: message.url,
    line: lineOf(message.group.sourceLine),
  });
  return { uid: message.group.uid, attributes, ends: endsOf(message) };
}

/** The messages of a page, in the order of the source. */
function messagesOf(page: SequenceGeometry): MessageGeo[] {
  return page.events.filter((event): event is MessageGeo => event.kind === 'message');
}

/** The column of a participant: from the top of its head to the end of its foot, or of its lifeline without one. */
function columnOf(
  p: ParticipantGeo,
  page: SequenceGeometry,
  { dx, dy }: Shift,
): Pick<XdotElement, 'x' | 'y' | 'width' | 'height'> {
  const top = p.createY ?? p.y;
  const bottom = page.showFootbox ? page.footerShapeY + p.height : page.lifelineEndY;
  return { x: p.x + dx, y: top + dy, width: p.width, height: bottom - top };
}

/**
 * What a participant shows as its name. Its head is one text, with a row for each label of its stereotype over
 * the name or under it (`Participant.java:129-140`); those rows are the `stereotype`, not the `label`.
 */
function nameOf(p: ParticipantGeo): string {
  const lines = placedLines(p.labelRuns);
  const rows = p.stereotypeLines?.length ?? 0;
  return textOfLines(p.stereotypeBottom === true ? lines.slice(0, lines.length - rows) : lines.slice(rows));
}

/** The labels of a participant's stereotype, shown or not, as the other engines' exports write them. */
function stereotypeOf(p: ParticipantGeo): string | undefined {
  if (p.stereotype === undefined) return undefined;
  return Stereotype.build(p.stereotype, false).getMultipleLabels().join(' ');
}

function participantOf(p: ParticipantGeo, order: number, page: SequenceGeometry, shift: Shift): XdotElement {
  const attributes = withoutEmpty({
    label: nameOf(p),
    type: p.type,
    alias: p.id,
    stereotype: stereotypeOf(p),
    URL: p.url?.url,
    tooltip: p.url?.tooltip,
    line: lineOf(p.sourceLine),
  });
  return { uid: p.uid, path: p.id, ...columnOf(p, page, shift), order, attributes, children: [] };
}

/** The anchor of each side that a message of the page ends at: a line down that side. */
function outsideAnchors(page: SequenceGeometry, order: number, { dx, dy }: Shift): XdotElement[] {
  const used = new Set(messagesOf(page).map(outsideOf));
  const sides = (Object.keys(OUTSIDE) as Side[]).filter((side) => used.has(side));
  return sides.map((side, index) => ({
    ...OUTSIDE[side],
    x: (side === 'left' ? 0 : page.totalWidth) + dx,
    y: dy,
    width: 0,
    height: page.totalHeight,
    order: order + index,
    attributes: {},
    children: [],
    anchor: true as const,
  }));
}

/** What the elements of a page are read with. */
interface Reading {
  readonly page: SequenceGeometry;
  readonly shift: Shift;
  /** Each participant as an element, by its code. */
  readonly participants: ReadonlyMap<string, XdotElement>;
}

/** A box as a cluster: its participants, then the boxes inside it. */
function boxOf(box: BoxGeo, reading: Reading): XdotElement {
  const { page, shift } = reading;
  const members = box.participantIds.flatMap((id) => reading.participants.get(id) ?? []);
  const inner = page.boxes.filter((other) => other.parentId === box.id).map((other) => boxOf(other, reading));
  const label = placedText(box.labelRuns);
  return {
    uid: box.id,
    path: label === '' ? UNTITLED_BOX : label,
    x: box.x + shift.dx,
    y: box.y + shift.dy,
    width: box.width,
    height: box.height,
    order: page.participants.length + page.boxes.indexOf(box),
    attributes: withoutEmpty({ label, type: TYPE_BOX }),
    children: [...members, ...inner],
  };
}

/** The elements of a page, outermost first: the boxes, the participants in no box, and the anchors. */
function elementsOf(page: SequenceGeometry, shift: Shift): XdotElement[] {
  const all = page.participants.map((p, index) => participantOf(p, index, page, shift));
  const reading: Reading = { page, shift, participants: new Map(all.map((element) => [element.path, element])) };
  const ids = new Set(page.boxes.map((box) => box.id));
  // A box whose parent is not drawn is drawn at the top.
  const roots = page.boxes.filter((box) => box.parentId === undefined || !ids.has(box.parentId));
  const boxed = new Set(page.boxes.flatMap((box) => box.participantIds));
  const free = all.filter((element) => !boxed.has(element.path));
  const anchors = outsideAnchors(page, page.participants.length + page.boxes.length, shift);
  return [...roots.map((box) => boxOf(box, reading)), ...free, ...anchors];
}

/** A block of the page as drawing calls, with its corner at the origin. */
interface DrawnBlock {
  readonly width: number;
  readonly height: number;
  /** How far below its corner the diagram starts: the height of a warning banner over it. */
  readonly originalY: number;
  draw(ug: UGraphic): void;
}

/** The diagram without its margin, under its warning banner where it has one. */
function blockOf(
  geo: SequencePluginGeometry,
  page: SequenceGeometry,
  theme: Theme,
  measurer: StringMeasurer,
): DrawnBlock {
  const { extent, margin } = exporterPlacement(page, theme);
  const { preChromeWidth: width = 0, preChromeHeight: height = 0 } = preChromeDims(extent, margin);
  const pageTheme = pageThemeOf(theme, measurer);
  const handwritten = theme.handwritten === true;
  const baked = SEQUENCE_DOCUMENT_MARGIN;
  const body = {
    width,
    height,
    draw(ug: UGraphic): void {
      // The geometry has the block inside the margin it was laid out with (`renderer-document.ts`).
      const inner = ug.apply(new UTranslate(-baked.left, -baked.top));
      // `if (isHandwritten) ug = new UGraphicHandwritten(ug)` (`TextBlockExporter.java:285-286`).
      drawSequencePasses(handwritten ? new UGraphicHandwritten(inner) : inner, page, pageTheme);
    },
  };
  if (geo.warnings === undefined || geo.warnings.length === 0) return { ...body, originalY: 0 };
  // `DiagramChromeFactory#addWarnings` is the first step (`DiagramChromeFactory.java:126`), as in `render`.
  const bounder = stringBounderOf(driverBounderFor(measurer), measurer);
  return warningBannerOver(body, geo.warnings, bounder, handwritten);
}

/**
 * The picture of one page (`newpage` cuts a diagram into several). The page parts go around the block
 * (`xdot-page.ts`), as the SVG export composes them around the same block (`assemble-svg-sequence.ts`).
 */
export function sequenceXdotPicture(
  geo: SequencePluginGeometry,
  theme: Theme,
  measurer: StringMeasurer,
  pageIndex = 0,
): XdotPicture {
  const page = paginateSequence(geo, pageIndex);
  const { margin } = exporterPlacement(page, theme);
  const block = blockOf(geo, page, theme, measurer);
  const baked = SEQUENCE_DOCUMENT_MARGIN;
  const shift = { dx: margin.left - baked.left, dy: margin.top - baked.top + block.originalY };
  const { width, height } = block;
  const walked = runInkWalk((ug) => block.draw(ug), driverBounderFor(measurer), measurer);
  const ink = { minX: walked.getMinX(), minY: walked.getMinY(), maxX: walked.getMaxX(), maxY: walked.getMaxY() };
  return {
    ...marginedDimension(block, margin),
    option: {
      backcolor: theme.colors.backgroundGradient ?? theme.colors.background,
      colorMapper: muteColorMapper(theme),
    },
    draw: (ug) => block.draw(ug.apply(new UTranslate(margin.left, margin.top))),
    elements: elementsOf(page, shift),
    links: messagesOf(page).map(messageOf),
    block: { width, height, margin, diagramType: DIAGRAM_TYPE_SEQUENCE, ink },
  };
}
