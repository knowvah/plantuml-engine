/**
 * renderer-note-opale.ts — T1e (opale note port): draws a `symbol ===
 * 'note'` leaf's Opale fold-outline + corner triangle instead of a plain
 * box, when `DescriptionNodeGeo.opale` resolved
 * ({@link opalesOf}, off the solved pass, with the SAME `Opale.ts
 * #resolveOpaleConnector` call `class/note-opale.ts#buildOpaleNoteGeo`
 * makes for the class engine's own note renderer). Split out of
 * `renderer-entity.ts` purely to keep that file under the project's
 * 500-line cap (it was already at 481 lines before this task) — no
 * behavior change to anything already in that file.
 *
 * `class/renderer-note.ts#renderOpaleNote` is the in-repo precedent this
 * mirrors, adapted from that engine's plain-string `path()` template
 * renderer to this engine's `UGraphic`-based one: `Opale.ts`'s
 * `opalePolygonLeft`/`Right`/`Up`/`Down`/`opaleCorner` return an SVG `d`
 * string (deliberately engine-agnostic — see `svg-path-builder.ts`'s own
 * doc comment on why those helpers target "renderers that draw plain SVG
 * strings"), so this module round-trips that string through
 * `SvgPath.ts#parseSvgPath` (the same adapter the sprite/`<$name>` glyph
 * renderer uses, `SvgNanoParser.ts#drawPath`) into a drawable `UPath`,
 * rather than duplicating the polygon arithmetic via `UPath`'s own
 * builder methods.
 *
 * @see ~/git/plantuml/.../svek/image/EntityImageNote.java:207-243 (drawU's opale branch)
 * @see ~/git/plantuml/.../svek/image/Opale.java:104-125 (drawU: polygon, corner, text —
 *      SAME marginX1/marginY translate as the plain-box case, applied by the CALLER,
 *      `renderer-entity.ts#drawNoteFallback`, unchanged for both branches)
 */
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import type { Paint } from '../../core/paint.js';
import type { UStroke } from '../../core/klimt/UStroke.js';
import type { UPath } from '../../core/klimt/shape/UPath.js';
import { Fore } from '../../core/klimt/Fore.js';
import { Back } from '../../core/klimt/Back.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import { parseSvgPath } from '../../core/klimt/sprite/SvgPath.js';
import { moveTo, lineTo } from '../../core/svg-path-builder.js';
import { Direction } from '../../core/abel/Direction.js';
import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import type { Bibliotekon } from '../../core/svek/Bibliotekon.js';
import type { SvekEdgeLine } from '../../core/svek/svek-edge-line.js';
import { XPoint2D } from '../../core/klimt/geom/XPoint2D.js';
import { corner, getPolygonLinked, polygonNormal } from '../../core/svek/image/OpalePolygons.js';
import type { DescriptionNodeGeo } from './layout-helpers-types.js';
import {
  OPALE_CORNERSIZE,
  opalePolygonLeft,
  opalePolygonRight,
  opalePolygonUp,
  opalePolygonDown,
  opaleCorner,
  resolveOpaleConnector,
  type OpaleBox,
  type OpaleConnector,
  type OpaleDirection,
} from '../../core/svek/image/Opale.js';

/** `plantuml.skin:322-326`'s `note { LineThickness 0.5 }` -- the default
 *  `style.getStroke()` (`EntityImageNote.java:269`) when no `<style> note {
 *  LineThickness }` override exists. Jar-verified against `tefeco-12-rato895`
 *  and a standalone `cloud cloud` / `note right: cloud's note` oracle probe. */
export const NOTE_STROKE_WIDTH = 0.5;

/** The note's resolved paints (`EntityImageNote.java:100-108`): `back` =
 *  `entity.getColors().getColor(BACK)` else the style `BackGroundColor`;
 *  `border` = the style `LineColor`; `stroke` = `style.getStroke()`. */
export interface NotePaints {
  readonly back: Paint;
  readonly border: Paint;
  readonly stroke: UStroke;
  /** `polygon.setDeltaShadow(this.shadowing)` (`EntityImageNote.java:109,281`; `Opale.java:122`): the note style's
   *  `Shadowing`, on the outline only. */
  readonly shadowing: number;
  /** `skinParam.getRoundCorner(CornerParam.DEFAULT, null)` (`EntityImageNote.java:270-272`), absent for 0. */
  readonly roundCorner?: number;
}

const OPALE_DIRECTIONS: Record<OpaleDirection, Direction> = {
  left: Direction.LEFT,
  right: Direction.RIGHT,
  up: Direction.UP,
  down: Direction.DOWN,
};

/** Dispatch table mirroring `class/renderer-note.ts#opaleOutline`'s own
 *  switch (`Opale.java:106-115`'s `strategy` dispatch). */
const OPALE_OUTLINE_BUILDERS: Record<OpaleDirection, (box: OpaleBox, connector: OpaleConnector, k?: number) => string> =
  {
    left: opalePolygonLeft,
    right: opalePolygonRight,
    up: opalePolygonUp,
    down: opalePolygonDown,
  };

/**
 * `Opale.getPolygonNormal(width, height, roundCorner)` with `roundCorner`
 * fixed at 0 (`getRoundCorner()` = `skinParam.getRoundCorner(CornerParam
 * .DEFAULT, null)`, 0 unless `skinparam roundCorner` is set -- the same
 * simplification every sibling `opalePolygon*` makes): `moveTo(0,0)
 * lineTo(0,height) lineTo(width,height) lineTo(width,cornersize)
 * lineTo(width-cornersize,0) lineTo(0,0)`.
 * @see ~/git/plantuml/.../svek/image/Opale.java:149-157
 */
function opalePolygonNormal(width: number, height: number): string {
  return [
    moveTo(0, 0),
    lineTo(0, height),
    lineTo(width, height),
    lineTo(width, OPALE_CORNERSIZE),
    lineTo(width - OPALE_CORNERSIZE, 0),
    lineTo(0, 0),
  ].join(' ');
}

/** `polygon.setDeltaShadow(shadowing)` (`EntityImageNote.java:281`, `Opale.java:122`). */
function shadowed(polygon: UPath, shadowing: number): UPath {
  polygon.setDeltaShadow(shadowing);
  return polygon;
}

/** `Opale#setRoundCorner`, `getRoundCorner()` (`EntityImageNote.java:261,270-272,276`): the arcs of `Opale.java:134-229`. */
function drawRoundedNoteShape(
  colored: UGraphic,
  node: DescriptionNodeGeo,
  paints: NotePaints,
  roundCorner: number,
): void {
  const { stroke, shadowing } = paints;
  const fold = corner(node.width, roundCorner, OPALE_CORNERSIZE);
  const opale = node.opale;
  if (opale === undefined) {
    colored
      .apply(stroke)
      .draw(shadowed(polygonNormal(node.width, node.height, roundCorner, OPALE_CORNERSIZE), shadowing));
    colored.draw(fold);
    return;
  }
  const bounds = { width: node.width, height: node.height, roundCorner, cornersize: OPALE_CORNERSIZE };
  const pp1 = new XPoint2D(opale.pp1.x, opale.pp1.y);
  const pp2 = new XPoint2D(opale.pp2.x, opale.pp2.y);
  const styled = colored.apply(stroke);
  styled.draw(shadowed(getPolygonLinked(OPALE_DIRECTIONS[opale.direction], bounds, pp1, pp2), shadowing));
  styled.draw(fold);
}

/**
 * Draws the note's outline polygon and fold triangle. The note's own box
 * origin is LOCAL (0,0) -- `drawEntity`'s caller already applied the node's
 * absolute `UTranslate`.
 *
 * - `node.opale` resolved: `Opale.drawU` (`Opale.java:104-127`) applies
 *   `bg`, `border`, THEN `stroke`, and draws the connector-notched polygon
 *   and the corner with that stroked graphic.
 * - otherwise: `EntityImageNote#drawNormal` (`EntityImageNote.java:272-286`)
 *   applies `bg` and `border`, strokes ONLY the polygon (`stroked.draw
 *   (polygon)`) and draws the corner (`ug.draw(Opale.getCorner(...))`) on the
 *   UNstroked graphic, so the fold keeps the default stroke width (1).
 *
 * `k` stays 1 (unscaled): description has no `ScaledTheme`.
 */
export function drawNoteShape(ug: UGraphic, node: DescriptionNodeGeo, paints: NotePaints): void {
  const box: OpaleBox = { origin: { x: 0, y: 0 }, width: node.width, height: node.height };
  const colored = ug.apply(new Back(paints.back)).apply(new Fore(paints.border));
  const roundCorner = paints.roundCorner ?? 0;
  const opale = node.opale;
  if (roundCorner !== 0) {
    drawRoundedNoteShape(colored, node, paints, roundCorner);
    return;
  }
  const corner = parseSvgPath(opaleCorner(box.origin, box.width), UTranslate.none());
  if (opale === undefined) {
    const polygon = parseSvgPath(opalePolygonNormal(box.width, box.height), UTranslate.none());
    colored.apply(paints.stroke).draw(shadowed(polygon, paints.shadowing));
    colored.draw(corner);
    return;
  }
  const connector: OpaleConnector = { pp1: opale.pp1, pp2: opale.pp2 };
  const styled = colored.apply(paints.stroke);
  const outline = parseSvgPath(OPALE_OUTLINE_BUILDERS[opale.direction](box, connector), UTranslate.none());
  styled.draw(shadowed(outline, paints.shadowing));
  styled.draw(corner);
}

/**
 * The opale of each note core folded its one link into (`isOpalisable`, `GraphvizImageBuilder.java:132-147, 256-270`):
 * the link's path in the note's frame, its far end pulled to the other image's border.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageNote.java:237-260
 */
function opaleOf(line: SvekEdgeLine, bibliotekon: Bibliotekon, sb: StringBounder) {
  const link = line.getLink();
  const onFirst = link.getEntity1().getLeafType() === LeafType.NOTE;
  const note = onFirst ? link.getEntity1() : link.getEntity2();
  const node = bibliotekon.getNode(note)!;
  const points = line.getSolved()!.points.map((p) => ({ x: p.x + line.getDelta().x, y: p.y + line.getDelta().y }));
  const size = { width: node.getWidth(), height: node.getHeight() };
  const opale = resolveOpaleConnector(size, node.getPosition(), points);
  if (opale === undefined) return undefined;
  const other = bibliotekon.getNode(link.getOther(note))!;
  const force = other.getMagneticBorder().getForceAt(points.at(-1)!, sb);
  return { note, opale: { ...opale, pp2: { x: opale.pp2.x + force.getDx(), y: opale.pp2.y + force.getDy() } } };
}

/** The opale of every note a line of the solved pass is folded into. */
export function opalesOf(
  bibliotekon: Bibliotekon,
  sb: StringBounder,
): Map<Entity, NonNullable<DescriptionNodeGeo['opale']>> {
  const out = new Map<Entity, NonNullable<DescriptionNodeGeo['opale']>>();
  for (const line of bibliotekon.allLines()) {
    if (!line.isOpale()) continue;
    const found = opaleOf(line, bibliotekon, sb);
    if (found !== undefined) out.set(found.note, found.opale);
  }
  return out;
}
