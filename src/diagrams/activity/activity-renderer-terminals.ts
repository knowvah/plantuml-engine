/**
 * Terminal-circle renderers: `start`/`stop`/`kill`/`end`, plus the
 * `spot` connector (mission add2-T2g). Split out of
 * `activity-renderer-shapes.ts` (T1c, 500-line hook) -- re-exported from
 * there so existing import sites are unchanged (same "pure-move re-export"
 * pattern as `activity-renderer-signal-shapes.ts`, which this file mirrors
 * by importing {@link actColors} back from the main shapes module).
 */
import type { ActivityNodeGeo } from './layout/tile-layout.js';
import type { Theme } from '../../core/theme.js';
import type { Paint } from '../../core/paint.js';
import { resolvePaint } from '../../core/svg.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { closeLink, startLink } from '../../core/klimt/drawing/link-part.js';
import { drawCircle, drawLine, type PagePoint, type ShapeInk } from './activity-ug.js';
import { END_CROSS_THICKNESS, STOP_INNER_DELTA } from './activity-layout-constants.js';
import {
  CIRCLE_END_LINE_THICKNESS,
  CIRCLE_INK,
  CIRCLE_LINE_THICKNESS,
  ELEMENT_LINE_THICKNESS,
  resolveSolidBucketColor,
} from './activity-style-defaults.js';
import { activityFontColor } from './activity-text-style.js';
import { activityDocumentStyleOf } from '../../core/activity-document-style.js';
import { fontConfigurationColor, inlineBack, scopedBack, scopedLine, svgBack } from './activity-scoped-colors.js';
import { Fore } from '../../core/klimt/Fore.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import { UCenteredCharacter } from '../../core/klimt/shape/UCenteredCharacter.js';
import { UText, type FontConfiguration } from '../../core/klimt/shape/UText.js';
import { UFont } from '../../core/klimt/font/UFont.js';
import { FontStack } from '../../core/klimt/font/FontStack.js';
import { PLAIN_SPOT_FONT_SIZE, PLAIN_SPOT_LETTERS } from '../../core/spot-glyph-plain-data.js';
import { actColors, drawNode } from './activity-renderer-shapes.js';
import { drawUrlRuns } from './activity-node-urls.js';
import { activityShadowingOf } from './activity-shadow.js';

/**
 * `circle { start, stop, end { LineColor #2 } } }` (`plantuml.skin:379-380`
 * light, `:687-692` `#d` dark) -- the three terminal circles' shared
 * STROKE default. Independent of `activityStartColor`/`activityEndColor`
 * (`Theme['colors']['graph']['activity']`'s `startColor`/`endColor`),
 * which are `BackgroundColor`-only converts (`FromSkinparamToStyle.java:
 * 137-138`) -- there is no upstream skinparam key mapping to `start`/
 * `end`'s `LineColor` at all (confirmed by grep of that file: only `stop`
 * has one, via `ActivityStopColor`, also unported), so this field is
 * NEVER set by a key handler and reads only the dark-mode seed
 * (`skinparam-theme-builder.ts#DARK_SCALAR_SEEDS`) or the light default.
 */
function circleInk(theme: Theme): string {
  return theme.colors.graph.activity?.circleInk ?? CIRCLE_INK;
}

/** A solid through `resolvePaint` (a name to its hex); a gradient stays whole, for the driver to write its `<defs>`. */
function ellipsePaint(paint: Paint): Paint {
  return typeof paint === 'string' ? (resolvePaint(paint).value ?? paint) : paint;
}

/**
 * add4-T3f: a circle's merged-style colours (`core/activity-circle-style
 * .ts`) -- priority-ordered, so a later `<style> root` (a theme's) or a
 * `skin` beats plantuml.skin's circle rule exactly as upstream merges
 * (`StyleIndex.java:220-229`, `DarkString.java:54-57,73-78`). Each half
 * falls back to the pre-existing default only when absent (a hand-built
 * `Theme`, or an unparsable `<style>` block).
 */
function circleColors(
  theme: Theme,
  leaf: 'start' | 'stop',
  fallback: { back: Paint; line: string },
  node: ActivityNodeGeo,
): { back: Paint; line: Paint } {
  const merged = theme.colors.graph.activity?.circleStyle?.[leaf];
  return {
    // `colors.getColor(style, BackGroundColor)`: the stereogroup's BACK beats the style's (`CircleStart.java:72`, `CircleEnd.java:75`).
    back: ellipsePaint(inlineBack(node) ?? svgBack(merged?.back) ?? fallback.back),
    // `colors.getColor(style, LineColor)`: the stereogroup's `line:` beats the style's (aar, `tusaxu-17`).
    line: ellipsePaint(node.lineColor ?? merged?.line ?? fallback.line),
  };
}

/**
 * The circle's ring stroke: `style.getStroke()` (`CircleStart.java:79`, `CircleEnd.java:83`,
 * `FtileCircleEndCross.java:106`) is the merged `LineThickness` of its signature -- `<style> start { LineThickness 5 }`
 * (`core/activity-document-style.ts`) over `plantuml.skin:378`'s default.
 */
function circleStroke(theme: Theme, leaf: 'start' | 'stop' | 'end', fallback: number): number {
  return activityDocumentStyleOf(theme)?.thickness[leaf] ?? fallback;
}

export function drawStart(ug: UGraphic, node: ActivityNodeGeo, theme: Theme): void {
  const cx = node.x + node.width / 2;
  const cy = node.y + node.height / 2;
  const r = node.height / 2;
  // @see DriverEllipseSvg.java -- upstream's start/end/kill circles are all
  // UEllipse shapes, never a dedicated circle driver. `LineThickness 1` on
  // the start/stop/end block (plantuml.skin:378): the jar fills AND
  // strokes the start terminal, but NOT in the same colour --
  // `FromSkinparamToStyle.java:137`: `addConvert("activityStartColor",
  // PName.BackGroundColor, SName.circle, SName.start)` -- `ActivityStart
  // Color` maps ONLY to the FILL, never `LineColor`. The stroke is always
  // the circle block's own (dark-seedable) {@link circleInk} default; it
  // was wrongly reusing the resolved fill colour, which painted the
  // border red along with the fill under `skinparam ActivityStartColor
  // red` (T2f mechanism 7, `poraji-17-goke817`), and before T2d-a it
  // stayed the light-only `CIRCLE_INK` constant even in dark mode
  // (`levuma-67-cego489`: jar stroke `#DDD`, ours `#222`).
  // add4-T3f: `CircleStart#drawU` -- `lineColor` stroke, `backColor` fill
  // (`svek/image/CircleStart.java:72-82`), both off the merged style.
  const { back, line } = circleColors(
    theme,
    'start',
    { back: actColors(theme).startFill, line: circleInk(theme) },
    node,
  );
  drawCircle(ug, cx, cy, r, {
    fill: back,
    stroke: line,
    strokeWidth: circleStroke(theme, 'start', CIRCLE_LINE_THICKNESS),
    deltaShadow: activityShadowingOf(theme).start, // `CircleStart.java:79-81`
  });
}

/**
 * `stop` draws nothing itself -- `FtileCircleStop#drawU` (`:87-89`)
 * delegates to a `CircleEnd` field. `CircleEnd#drawU` (`svek/image/
 * CircleEnd.java:72-103`): outer ellipse unfilled, stroked in the resolved
 * circle ink at the block's own `LineThickness 1` (plantuml.skin:378);
 * inner ellipse inset by `delta` (`STOP_INNER_DELTA`, `:88`) on every side,
 * filled in the same ink. `outerR` is `node.height/2` (the tile and the
 * drawn ellipse share one SIZE by construction, `gtile-stop.ts`), so
 * `innerR = outerR - delta`, never an independent fraction (the old
 * `* 0.55` was unsourced and is deleted -- D3).
 *
 * The inner ellipse's draw call (`:102`) carries no EXPLICIT
 * `.apply(style.getStroke())` in its own chain -- reading the method body
 * alone suggests it inherits whatever ambient stroke the caller's `ug` had
 * on entry. The jar's own rendered SVG (`bareka-88-fusu160`,
 * `numalo-91-pole243`) settles it: BOTH ellipses carry the identical
 * `stroke:#222;stroke-width:1`, so this port draws the inner ellipse with
 * the SAME explicit stroke/width as the outer one, not bare `fill`.
 * @see net/sourceforge/plantuml/activitydiagram3/ftile/vertical/FtileCircleStop.java:55,87-94
 * @see net/sourceforge/plantuml/svek/image/CircleEnd.java:55,72-103
 */
export function drawStop(ug: UGraphic, node: ActivityNodeGeo, theme: Theme): void {
  const cx = node.x + node.width / 2;
  const cy = node.y + node.height / 2;
  const outerR = node.height / 2;
  const innerR = outerR - STOP_INNER_DELTA;
  // `FromSkinparamToStyle.java:139`: `addConvert("activityStopColor",
  // PName.LineColor, SName.circle, SName.stop)` -- `stop` has its OWN
  // skinparam target, distinct from `end`'s `activityEndColor` (`:138`,
  // `SName.circle, SName.end`). Reusing `actColors(theme).endFill` here
  // made `stop` incorrectly inherit `ActivityEndColor` (T2f mechanism 7,
  // `poraji-17-goke817`: `ActivityEndColor red` left `stop` red). No
  // `ActivityStopColor`-reading theme field exists yet (would need its
  // own dedicated field the same way {@link circleInk} is its own field,
  // not this task's `circleInk` -- reported, not added), so this reads
  // the plain circle-block default (dark-seeded via {@link circleInk}),
  // same as the jar does absent that skinparam (T2d-a: was the light-only
  // `CIRCLE_INK` constant; `levuma-67-cego489`'s jar SVG shows BOTH
  // ellipses at `fill`/`stroke` `#DDD` in dark mode, ours stayed `#222`).
  // add4-T3f: `CircleEnd#drawU` -- outer ring `lineColor`, inner disc
  // `backColor` fill + `lineColor` stroke (`CircleEnd.java:74-102`; equal
  // colours take `HColors.middle`, which is that same colour). Both off the
  // merged style, which carries `ActivityStopColor` too (`LineColor`,
  // `FromSkinparamToStyle.java:139`).
  const ink = circleInk(theme);
  const { back, line } = circleColors(theme, 'stop', { back: ink, line: ink }, node);
  drawCircle(ug, cx, cy, outerR, {
    fill: 'none',
    stroke: line,
    strokeWidth: circleStroke(theme, 'stop', CIRCLE_LINE_THICKNESS),
    deltaShadow: activityShadowingOf(theme).stop, // `CircleEnd.java:83-85`: the outer ring only
  });
  // The inner disc: `ug` (never re-applied the style stroke, `CircleEnd.java:102`) keeps `UStroke.simple()`.
  drawCircle(ug, cx, cy, innerR, { fill: back, stroke: line, strokeWidth: CIRCLE_LINE_THICKNESS });
}

/**
 * Every `<line>` the jar's activity engine emits has `y1 <= y2` --
 * `ActivityDiagram3.java` wraps the WHOLE diagram's drawing `UGraphic` in
 * `CompressionXorYBuilder`'s pair of `UGraphicCompressOnXorY` (ON_X then
 * ON_Y, per the project's own `activity-klimt-compress` mission), and
 * THAT class's private `drawLine(x1,y1,x2,y2)` (`UGraphicCompressOnXorY
 * .java:142-148`) swaps the endpoints whenever `y1 > y2` before drawing:
 * `if (y1 > y2) { drawLine(x2, y2, x1, y1); return; }`. A `ULine` with a
 * NEGATIVE `dy` (e.g. `FtileCircleEndCross`'s second diagonal, `size2,
 * -size2`) therefore serialises with its start/end swapped relative to
 * the raw `UTranslate`+`ULine` arithmetic (T2f mechanism 2, verified
 * against `fabexi-81-dife869`'s jar SVG byte-for-byte: the two points are
 * identical, only the x1/y1 vs x2/y2 assignment is transposed). This
 * compress wrapper lives under `core/klimt/**`, which T2f may not edit
 * (D7) -- the activity side normalises every line it draws with this
 * SAME helper, rather than depending on a ported compress pass.
 *
 * b3/T3a (family B/ORD): exported so `renderer.ts#drawEdgeSegments` can
 * apply the IDENTICAL swap to every edge segment line, not just this
 * file's end-cross diagonals -- one normalisation, every `<line>` draw
 * site, matching `UGraphicCompressOnXorY.java:142-146`'s own unconditional
 * scope (it wraps the WHOLE diagram, every `ULine`, not a chosen few).
 */
export function drawOrderedLine(ug: UGraphic, from: PagePoint, to: PagePoint, ink: ShapeInk): void {
  if (from.y > to.y) drawLine(ug, to, from, ink);
  else drawLine(ug, from, to, ink);
}

/**
 * Renders an `end` node: an unfilled, stroked circle plus an inset X --
 * `FtileCircleEndCross#drawU` (`:98-117`), which draws itself (no
 * delegate, unlike `stop`). Outer ellipse: `SIZE = 20` (`:61`), stroked at
 * `circle { end { LineThickness 1.5 } }` (plantuml.skin:383, `:106-107`).
 * Cross (`:109-115`): a HARDCODED `thickness = 2.5` (`END_CROSS_THICKNESS`,
 * independent of the style's stroke), `size2 = (SIZE - thickness) /
 * sqrt(2)`, `delta = (SIZE - size2) / 2` -- two diagonals inset `delta`
 * from the tile's own bounding box, NOT tip-to-border lines through the
 * centre at the outer radius (the old `r * SQRT1_2` construction was
 * unsourced and is deleted). The second diagonal's `dy` is negative
 * (`-size2`), so it goes through {@link drawOrderedLine} (T2f mechanism 2).
 * @see net/sourceforge/plantuml/activitydiagram3/ftile/vertical/FtileCircleEndCross.java:61,98-121
 */
export function drawEnd(ug: UGraphic, node: ActivityNodeGeo, theme: Theme): void {
  const cx = node.x + node.width / 2;
  const cy = node.y + node.height / 2;
  const r = node.height / 2;
  const size = node.height;
  const size2 = (size - END_CROSS_THICKNESS) / Math.SQRT2;
  const delta = (size - size2) / 2;
  const endFill = endLine(theme);
  const crossStyle = { stroke: endFill, strokeWidth: END_CROSS_THICKNESS };
  drawCircle(ug, cx, cy, r, {
    fill: 'none',
    stroke: ellipsePaint(endFill),
    strokeWidth: circleStroke(theme, 'end', CIRCLE_END_LINE_THICKNESS),
    deltaShadow: activityShadowingOf(theme).end, // `FtileCircleEndCross.java:78,105`
  });
  const left = node.x + delta;
  drawOrderedLine(ug, { x: left, y: node.y + delta }, { x: left + size2, y: node.y + delta + size2 }, crossStyle);
  const bottom = node.y + size - delta;
  drawOrderedLine(ug, { x: left, y: bottom }, { x: left + size2, y: bottom - size2 }, crossStyle);
}

/**
 * `FtileCircleEndCross.java:79,105,109-114`: the ring and both cross lines are `LineColor`, the merged style of
 * `circle, end` (`VCompactFactory.java:97`), T2a's bucket (D2); `ActivityEndColor` is that `LineColor`
 * (`FromSkinparamToStyle.java:138`), the flat tier below it.
 */
function endLine(theme: Theme): Paint {
  return scopedLine(theme, 'circle.end') ?? actColors(theme).endFill;
}

/** `VCompactFactory.java:105`, `FtileCircleSpot.java:102-103`: its own colour, else the merged style's `BackGroundColor`,
 *  T2a's bucket (D2). */
function spotBack(node: ActivityNodeGeo, theme: Theme): Paint {
  return inlineBack(node) ?? scopedBack(theme, 'circle.spot') ?? theme.colors.nodeBackground;
}

/** `FtileCircleSpot.java:75`: `fc` off the same merged style. */
function spotFont(theme: Theme): string {
  return resolveSolidBucketColor(theme.colors.elements?.['circle.spot']?.font) ?? activityFontColor(theme, 'circle');
}

/**
 * `(X)` / `#color:(X)` -- the circled-character connector (mission
 * add2-T2g). `FtileCircleSpot#drawU` (`:98-105,108-109`) fills AND
 * strokes the circle in the merged style's BackgroundColor/LineColor,
 * then draws the character centred via `UCenteredCharacter`. `circle,
 * spot`'s merged `Style` carries NO skinparam convert of its own
 * (confirmed by grep of `FromSkinparamToStyle.java`, unlike `circle,
 * start/stop/end`, which have `activityStartColor`/`activityStopColor`/
 * `activityEndColor`) -- so, unlike {@link drawStart}/{@link drawStop}/
 * {@link drawEnd}, this draws the PLAIN root ink
 * (`theme.colors.nodeBackground`/`theme.colors.border`), never through
 * {@link actColors}'s themed `start`/`stop`/`end` buckets. `color`
 * overrides ONLY the fill (`addSpot(spot, color)`,
 * `ActivityDiagram3.java:131-137`).
 *
 * Stroke width is {@link ELEMENT_LINE_THICKNESS} (0.5), NOT
 * `activityLineThickness(theme, 'circle')`'s own default
 * (`CIRCLE_LINE_THICKNESS` = 1): that default exists for `start`/`stop`/
 * `end`'s own
 * MORE SPECIFIC `circle,start,stop,end{LineThickness 1}` rule
 * (`plantuml.skin:379`), which `circle,spot` has no equivalent of, so its
 * merged style falls through to the generic `element{LineThickness 0.5}`
 * tier instead (`plantuml.skin:93`). Verified against the jar's own SVG
 * (`vilecu-41-tete416`: `stroke:#181818;stroke-width:0.5`), not assumed.
 *
 * T3g: the character is a `UCenteredCharacter` (`:110-111`), which the SVG
 * driver draws as the platform AWT glyph OUTLINE captured for it
 * (`core/spot-glyph-plain-data.ts`'s own doc comment:
 * `DriverCenteredCharacterSvg.java:62-87`'s `<text>` branch (`:71-76`) fires
 * only for `FileFormat.SVG_DETERMINISTIC`, a format this port's oracle
 * renders never select, so the jar always draws the `<path>` branch;
 * `svg.setFillColor(textColor)` at `:84`, independent of this circle's own
 * `backColor`/`color` override). A character with no captured outline
 * still falls back to that `<text>` branch's own literal geometry
 * (`x - 5, y + 5`, `monospace`, size 14) rather than drawing nothing; every
 * letter and digit is captured.
 * @see net/sourceforge/plantuml/activitydiagram3/ftile/vertical/FtileCircleSpot.java:84-111
 * @see net/sourceforge/plantuml/style/FromSkinparamToStyle.java:137-139
 */
export function drawSpot(ug: UGraphic, node: ActivityNodeGeo, theme: Theme): void {
  const cx = node.x + node.width / 2;
  const cy = node.y + node.height / 2;
  const r = node.width / 2;
  drawCircle(ug, cx, cy, r, {
    fill: ellipsePaint(spotBack(node, theme)),
    stroke: scopedLine(theme, 'circle.spot') ?? theme.colors.border, // `FtileCircleSpot.java:102-103`
    strokeWidth: ELEMENT_LINE_THICKNESS,
  });
  const char = node.label ?? '';
  if (char === '') return;
  const glyph = ug.apply(new Fore(spotFont(theme)));
  if (PLAIN_SPOT_LETTERS.has(char)) {
    // `FtileCircleSpot.java:110-111`.
    glyph.apply(new UTranslate(cx, cy)).draw(new UCenteredCharacter(char, SPOT_FONT));
    return;
  }
  // No outline of this character was captured: the text of the driver's other branch
  // (`DriverCenteredCharacterSvg.java:71-76`), which the jar takes for `SVG_DETERMINISTIC` alone.
  // A wrong but present glyph, where the outline is one nobody has scraped.
  glyph.apply(new UTranslate(cx - 5, cy + 5)).draw(UText.build(char, spotTextFont(theme)));
}

/**
 * `fc.getFont()` of `circle, spot` (`FtileCircleSpot.java:75,111`): no rule of `plantuml.skin` names a font for it, so
 * it is root's, SansSerif 14 (`plantuml.skin:6-16`), and that is the one face its outlines were captured in
 * (`core/spot-glyph-plain-data.ts`).
 */
const SPOT_FONT = new UFont(FontStack.build(FontStack.SANS_SERIF), undefined, PLAIN_SPOT_FONT_SIZE);

/** `svg.text(c, x - 5, y + 5, "monospace", 14, ...)` (`DriverCenteredCharacterSvg.java:73-74`), in the spot's colour. */
function spotTextFont(theme: Theme): FontConfiguration {
  return { family: 'monospace', size: 14, color: fontConfigurationColor(spotFont(theme)), styles: new Set() };
}

/** The `UParam` default stroke a `UGraphic` carries before any `.apply(
 *  UStroke)` -- `UStroke.simple()`, thickness 1. `drawGoto` applies colours
 *  only, so its two lines keep it. Same value as `renderer.ts`'s private
 *  `SIMPLE_STROKE_WIDTH` (not exported; outside this task's write-set).
 * @see net/sourceforge/plantuml/klimt/UStroke.java:75-77 */
const GOTO_STROKE_WIDTH = 1;

/** The jump line of a `goto`: from the goto, level to above or below its label, and up or down to it. */
export type GotoJump = readonly [from: PagePoint, corner: PagePoint, dest: PagePoint];

/**
 * The jump line of each `goto` that has one, over a node sequence in draw order: to the label of its name that was
 * drawn last before it. Without one nothing is drawn (`UGraphicDispatchFtile.java:108-109`).
 * {@link drawNodesDispatchingGotos} says which nodes take part.
 */
export function gotoJumpsOf(nodes: readonly ActivityNodeGeo[]): Map<ActivityNodeGeo, GotoJump> {
  const positions = new Map<string, PagePoint>();
  const jumps = new Map<ActivityNodeGeo, GotoJump>();
  for (const node of nodes) {
    if (node.dispatched === false) continue;
    const name = node.label ?? '';
    if (node.kind === 'label') positions.set(name, { x: node.x, y: node.y });
    const dest = node.kind === 'goto' ? positions.get(name) : undefined;
    if (dest !== undefined) jumps.set(node, [{ x: node.x, y: node.y }, { x: dest.x, y: node.y }, dest]);
  }
  return jumps;
}

/**
 * `FtileGoto`'s jump line, drawn by the dispatcher rather than the tile
 * (`FtileGoto` itself draws nothing): from the goto's point-in --
 * `FtileEmpty`'s `(width / 2, 0)`, i.e. the zero-size node's own `(x, y)`
 * -- `ULine.hline(dx)` then, translated by `dx`, `ULine.vline(dy)` to the
 * recorded label translate. Coloured by `gotoColor`, the merged
 * `activityDiagram.goto` LineColor (`Swimlanes.java:246-249`); `plantuml.skin`
 * has no `goto` rule, so that is root `LineColor` -- `theme.colors.border`.
 * No stroke is applied, so the default `UStroke` (thickness 1). A goto with
 * no label drawn before it (`dest == null`) draws nothing (`:108-109`).
 * Both lines go through {@link drawOrderedLine}: a jump back up has `dy < 0`.
 * @see net/sourceforge/plantuml/activitydiagram3/ftile/UGraphicDispatchFtile.java:101-119
 */
function drawGoto(ug: UGraphic, [from, corner, dest]: GotoJump, theme: Theme): void {
  const style = {
    stroke: scopedLine(theme, 'goto') ?? theme.colors.border,
    strokeWidth: GOTO_STROKE_WIDTH,
  };
  drawOrderedLine(ug, from, corner, style);
  drawOrderedLine(ug, corner, dest, style);
}

/**
 * `UGraphicDispatchFtile#draw` over a node sequence in draw order: every
 * node draws as {@link drawNode}; a `label` node records its translate
 * under its name (`positions.put`, so a later label of the same name wins)
 * AFTER drawing, and a `goto` node draws {@link drawGoto} after its own
 * (empty) draw. A node flagged `dispatched: false` was drawn by its
 * parent's direct `drawU` call, which never reaches the dispatcher's
 * `instanceof` hooks (`vertical/FtileDecorate.java:79-80`), so it is
 * neither recorded nor drawn. Upstream installs the dispatcher only on the single-lane
 * path (`Swimlanes.java:251-258` -- `drawWhenSwimlanes` never wraps it), so
 * this is for the plain node loop, not the swimlane chrome pass.
 * @see net/sourceforge/plantuml/activitydiagram3/ftile/UGraphicDispatchFtile.java:70-85
 * @see net/sourceforge/plantuml/activitydiagram3/ftile/TextBlockInterceptorUDrawable.java:61-64
 */
export function drawNodesDispatchingGotos(ug: UGraphic, nodes: readonly ActivityNodeGeo[], theme: Theme): void {
  const jumps = gotoJumpsOf(nodes);
  drawUrlRuns(ug, nodes, theme, (node) => {
    drawNode(ug, node, theme);
    const jump = jumps.get(node);
    if (jump === undefined) return;
    // Port-only: the link the jump line is a piece of, for a graphic that keeps it (`link-part.ts`).
    if (node.xdotLink !== undefined) startLink(ug, node.xdotLink);
    drawGoto(ug, jump, theme);
    if (node.xdotLink !== undefined) closeLink(ug);
  });
}
