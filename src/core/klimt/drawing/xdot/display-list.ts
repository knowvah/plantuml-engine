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
import { markLinkPart, type LinkPart } from '../link-part.js';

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
  | { readonly op: 'linkPart'; readonly part: LinkPart };

export type DisplayList = readonly DisplayEntry[];

/** The group and link calls of a backend. A backend may lack them, as the callers of `startGroup` allow. */
type Structured = Partial<{
  startGroup(group: UGroup): void;
  closeGroup(): void;
  startUrl(url: DisplayUrl): void;
  closeUrl(): void;
}>;

function replayDraw(entry: DisplayDraw, ug: UGraphic): void {
  const origin = ug.getTranslate();
  ug.apply(new UTranslate(entry.dx - origin.getDx(), entry.dy - origin.getDy()))
    .apply(entry.stroke)
    .apply(new Fore(entry.color))
    .apply(new Back(entry.backcolor))
    .apply(entry.hidden ? UHidden.HIDDEN : UHidden.NORMAL_SHOWN)
    .draw(entry.shape);
}

/** Makes on `ug` the calls that were recorded, in the order they were made. */
export function replay(list: DisplayList, ug: UGraphic): void {
  const structured = ug as UGraphic & Structured;
  for (const entry of list) {
    if (entry.op === 'draw') replayDraw(entry, ug);
    else if (entry.op === 'startGroup') structured.startGroup?.(entry.group);
    else if (entry.op === 'closeGroup') structured.closeGroup?.();
    else if (entry.op === 'startUrl') structured.startUrl?.(entry.url);
    else if (entry.op === 'linkPart') markLinkPart(ug, entry.part);
    else structured.closeUrl?.();
  }
}
