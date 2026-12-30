/**
 * The display list (ADR-004 decision 6, #419): every call a drawing makes on its backend, in order, with
 * the stroke, the colours and the position each shape was drawn with. It is the form the xdot output is
 * made from, and it loses nothing: `replay` into `UGraphicSvg` gives the SVG that a direct drawing gives.
 *
 * Upstream PlantUML has no such list; it draws straight into one backend for each format
 * (`TextBlockExporter.java:349-390`), and so does the SVG output here.
 */
import { Back } from '../../Back.js';
import { Fore } from '../../Fore.js';
import type { UGraphic } from '../../UGraphic.js';
import type { UShape } from '../../UShape.js';
import type { UStroke } from '../../UStroke.js';
import { UTranslate } from '../../UTranslate.js';
import type { HColorOrPaint } from '../../color/ColorMapper.js';
import { UHidden } from '../../shape/UHidden.js';
import type { UGroup } from '../../shape/UGroup.js';
import { closeElement, markConnector, startElement, type ConnectorMark } from '../element-mark.js';
import { closeLink, markLinkPart, startLink, type LinkPart } from '../link-part.js';

/** A link, as `UGraphicSvg#startUrl` takes it. */
export interface DisplayUrl {
  readonly url: string;
  readonly tooltip: string;
}

/** One shape and the state it was drawn in. The colours are already resolved on the diagram's background. */
export interface DisplayDraw {
  readonly op: 'draw';
  /** The shape as it was drawn. Drawing code makes a shape, draws it and lets go of it, so it is not copied. */
  readonly shape: UShape;
  readonly stroke: UStroke;
  readonly color: HColorOrPaint;
  readonly backcolor: HColorOrPaint;
  /** Where the shape's origin is on the page. */
  readonly dx: number;
  readonly dy: number;
  /** Whether the shape was drawn hidden (`UHidden.HIDDEN`): what that leaves is for the backend that replays. */
  readonly hidden: boolean;
}

export type DisplayEntry =
  | DisplayDraw
  | { readonly op: 'startGroup'; readonly group: UGroup }
  | { readonly op: 'closeGroup' }
  | { readonly op: 'startUrl'; readonly url: DisplayUrl }
  | { readonly op: 'closeUrl' }
  | { readonly op: 'linkPart'; readonly part: LinkPart }
  | { readonly op: 'startLink'; readonly uid: string }
  | { readonly op: 'closeLink' }
  | DisplayElement
  | { readonly op: 'closeElement' }
  | { readonly op: 'connector'; readonly mark: ConnectorMark };

/** The scope of an element (`element-mark.ts`), with its box on the page. */
export interface DisplayElement {
  readonly op: 'startElement';
  readonly uid: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type DisplayList = readonly DisplayEntry[];

/** The group and link calls of a backend. A backend may lack them, as the callers of `startGroup` allow. */
type Structured = Partial<{
  startGroup(group: UGroup): void;
  closeGroup(): void;
  startUrl(url: DisplayUrl): void;
  closeUrl(): void;
}>;

/** `ug` moved so that its origin is at `x`, `y` from `origin`. */
function at(ug: UGraphic, origin: UTranslate, x: number, y: number): UGraphic {
  const now = ug.getTranslate();
  return ug.apply(new UTranslate(origin.getDx() + x - now.getDx(), origin.getDy() + y - now.getDy()));
}

function replayDraw(entry: DisplayDraw, ug: UGraphic, origin: UTranslate): void {
  at(ug, origin, entry.dx, entry.dy)
    .apply(entry.stroke)
    .apply(new Fore(entry.color))
    .apply(new Back(entry.backcolor))
    .apply(entry.hidden ? UHidden.HIDDEN : UHidden.NORMAL_SHOWN)
    .draw(entry.shape);
}

/** The marks of `element-mark.ts` and `link-part.ts`: a backend that does not listen is not told. */
function replayMark(entry: Exclude<DisplayEntry, DisplayDraw>, ug: UGraphic, origin: UTranslate): boolean {
  if (entry.op === 'linkPart') markLinkPart(ug, entry.part);
  else if (entry.op === 'startLink') startLink(ug, entry.uid);
  else if (entry.op === 'closeLink') closeLink(ug);
  else if (entry.op === 'startElement') startElement(at(ug, origin, entry.x, entry.y), entry);
  else if (entry.op === 'closeElement') closeElement(ug);
  else if (entry.op === 'connector') markConnector(at(ug, origin, 0, 0), entry.mark);
  else return false;
  return true;
}

/** The corner of the page. */
const PAGE = new UTranslate(0, 0);

/**
 * Makes on `ug` the calls that were recorded, in the order they were made. The recording is of a page, and is put
 * with its corner at `origin`: the corner of `ug`'s page, or where a recording that is one part of a larger
 * drawing belongs in it.
 */
export function replay(list: DisplayList, ug: UGraphic, origin: UTranslate = PAGE): void {
  const structured = ug as UGraphic & Structured;
  for (const entry of list) {
    if (entry.op === 'draw') replayDraw(entry, ug, origin);
    else if (replayMark(entry, ug, origin)) continue;
    else if (entry.op === 'startGroup') structured.startGroup?.(entry.group);
    else if (entry.op === 'closeGroup') structured.closeGroup?.();
    else if (entry.op === 'startUrl') structured.startUrl?.(entry.url);
    else if (entry.op === 'closeUrl') structured.closeUrl?.();
  }
}
