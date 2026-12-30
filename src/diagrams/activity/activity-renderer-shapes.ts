/**
 * Activity node-shape rendering: per-shape SVG emitters (start/stop/end,
 * action -- plain or `BoxStyle`d, `activity-renderer-signal-shapes.ts` --,
 * bar, diamond, hexagon, note) plus the
 * drawNode dispatcher and shared label/color helpers. Split out of
 * `renderer.ts` (line cap); text `x` math lives in `activity-text-placement`.
 */

import type { ActivityNodeGeo } from './layout/tile-layout.js';
import type { Theme } from '../../core/theme.js';
import type { Paint } from '../../core/paint.js';
import type {} from '../../core/dispatcher.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import type { UPath } from '../../core/klimt/shape/UPath.js';
import { drawOwned, drawPath, drawRect } from './activity-ug.js';
import { drawComposite as drawCompositeFrame } from './activity-renderer-composite.js';
import {
  noteFoldPath,
  noteBodyNormal,
  noteBodySpikeRight,
  noteBodySpikeLeft,
  noteFillOf,
  noteLineOf,
  noteLineThickness,
} from './activity-renderer-note-shapes.js';
import { noteShadowing } from './activity-shadow.js';
import {
  ACTIVITY_BAR_FILL,
  CIRCLE_INK,
  activityFontSize,
  activityLineThickness,
  activityRoundCorner,
} from './activity-style-defaults.js';
import { drawBar, drawSplitLine } from './activity-renderer-bars.js';
import {
  activityBoxLine,
  inlineBack,
  scopedBack,
  stereotypeBack,
  stereotypeLine,
  withInlineBoxColors,
  withStereotypeFont,
} from './activity-scoped-colors.js';
import {
  drawIfMerge,
  drawIfLabel,
  drawDiamond,
  drawHexagonPolygon,
  drawHexagonOwnLabel,
  drawIfSplitShape,
  diamondColors,
} from './activity-renderer-if-shapes.js';
import { drawBoxStyleAction } from './activity-renderer-signal-shapes.js';
import { drawStart, drawStop, drawEnd, drawSpot } from './activity-renderer-terminals.js';
import { boxStyleName } from './tiles/gtile-action.js';
import { drawActionLabel, drawNoteLabel } from './activity-creole-sheet.js';
import { activityDebugOf } from '../../core/activity-debug-option.js';
import { drawEmojiBox, emojiBoxBlocks } from './activity-box-emoji.js';
import { openerBuilderTheme } from './layout/style-position.js';
import { boxFontConfiguration, boxPaintExtras, withActivityBox } from './activity-box-theme.js';

// Pure-move re-exports (500-line splits T1c/T3f): these symbols now live in
// `activity-renderer-terminals.ts`/`activity-renderer-if-shapes.ts`
// respectively, each importing `actColors`/
// `centeredFirstBaselineY` BACK from this file (safe circularity: function
// definitions only, never called at module-load time) -- existing importers
// of these names are unchanged.
export { drawStart, drawStop, drawEnd, drawSpot };
export { drawDiamond };

// ---------------------------------------------------------------------------
// Multi-line labels: one <text> per line, T3 (aeg)
// ---------------------------------------------------------------------------

/**
 * The per-line baseline ADVANCE, and the ASCENT fraction used to place a
 * centred block's first line -- T3's D4 citation. Verified on
 * `boxoto-53-sifo232`: the jar's two label lines sit at y=139.333 and
 * y=151.333, 12.0 apart at `font-size="12"` -- an advance of EXACTLY 1x
 * font size, not the `fontSize * 1.4` this file used before T3.
 * @see net/sourceforge/plantuml/klimt/drawing/font/StringBounderFromWidthTable.java:71
 *      -- `calculateDimension`'s returned height is `size` (the raw font
 *      size), unconditionally: `final double height = size;`.
 * @see net/sourceforge/plantuml/klimt/font/StringBounder.java:47 -- the
 *      default `getDescent` is `font.getSize2D() / 4.5`.
 * This port's own `WidthTableMeasurer` (`src/core/measurer.ts`) already
 * carries both as `measure(text, font).height === font.size` and
 * `getDescent(font, text) === font.size / 4.5`, and sequence's own
 * multi-line note bodies use exactly this formula
 * (`sequence-layout-events.ts#noteBodyRuns`). Activity's per-line advance
 * mirrors it: `ASCENT_FRACTION = 1 - 1/4.5 = 7/9`, replacing the old
 * `lh * 0.8` approximation (0.8 was already close to 7/9 ≈ 0.7778 --
 * likely someone's earlier hand-rounding of the same ratio, never cited).
 */
export const ASCENT_FRACTION = 1 - 1 / 4.5;

/** First baseline Y so an N-line block is vertically centred around `cy`,
 *  using the cited advance/ascent above instead of the old `lh * 0.8`.
 *  `lineCount = 1` is this same formula's reduction to a SINGLE centred
 *  line (`cy + lineHeight * (ASCENT_FRACTION - 1/2)`) -- jar-verified
 *  against `rerovo-62-nazo755`'s hexagon label (`cy=27`, `fontSize=11`:
 *  jar `y=30.056`, exactly `27 + 11 * 5/18`) and `rarodo-65-fudu505`'s
 *  action-box label once expressed relative to `rect.y` (D1, exported for
 *  `renderer.ts`'s edge-label use, which centres on the same formula). */
export function centeredFirstBaselineY(cy: number, lineHeight: number, lineCount: number): number {
  return cy - (lineHeight * lineCount) / 2 + lineHeight * ASCENT_FRACTION;
}

// ---------------------------------------------------------------------------
// Activity-specific color resolution
// ---------------------------------------------------------------------------

export interface ActivityColors {
  nodeFill: Paint; // add2 T3h (family PAINT): gradients, not solid-only
  nodeBorder: Paint;
  barFill: Paint; // `FtileBlackBlock.java:105-106`: a gradient too
  startFill: string;
  endFill: string;
  diamondFill: Paint; // shares activityBackground's fallback tier
  diamondBorder: Paint;
}

/** `FtileBox.java:98,165`: the merged style's `BackGroundColor`, T2a's bucket (D2). */
function activityBack(theme: Theme): Paint {
  return scopedBack(theme, 'activity') ?? theme.colors.graph.activity?.background ?? theme.colors.nodeBackground;
}

/** `FtileBlackBlock.java:98,105-106`: the same merged read. */
function activityBarBack(theme: Theme): Paint {
  return scopedBack(theme, 'activitybar') ?? theme.colors.graph.activity?.barColor ?? ACTIVITY_BAR_FILL;
}

export function actColors(theme: Theme): ActivityColors {
  const act = theme.colors.graph.activity;
  return {
    nodeFill: activityBack(theme),
    // `FtileBox.java:98,164`: the merged `LineColor`, T2a's bucket (D2).
    nodeBorder: activityBoxLine(theme),
    // `activityBar { BackgroundColor #5 }` (plantuml.skin:387, D4).
    barFill: activityBarBack(theme),
    // `circle { start,stop,end { LineColor #2; BackgroundColor #2 } } }`
    // (plantuml.skin:379-380) -- SAME token for stroke/fill, `#2` resolved
    // through the ported `HColorSet` digit-length parser (D5). A user's
    // `skinparam ActivityStartColor` still wins (last tier, not first).
    startFill: act?.startColor ?? CIRCLE_INK,
    endFill: act?.endColor ?? CIRCLE_INK,
    diamondFill: diamondColors(act, theme).fill,
    diamondBorder: diamondColors(act, theme).border,
  };
}

// ---------------------------------------------------------------------------
// Node shape renderers
// ---------------------------------------------------------------------------
// `drawStart`/`drawStop`/`drawEnd` live in
// `activity-renderer-terminals.ts` (T1c, 500-line hook) -- re-exported
// above.

/** A box's back: its own colour (`FtileBox.java:163`, `eventuallyOverride(specBack)`), the stereotype's style
 *  (`:146`, `withTOBECHANGED`), the merged `BackGroundColor` (`:165`). */
export function actionFillOf(node: Pick<ActivityNodeGeo, 'color' | 'stereotype'>, theme: Theme): Paint {
  return inlineBack(node) ?? stereotypeBackOf(node, theme) ?? actColors(theme).nodeFill;
}

/** The one-label stereotype tier, where the box holds no merged style (`activity-box-theme.ts`) to read instead. */
function stereotypeBackOf(node: Pick<ActivityNodeGeo, 'stereotype'>, theme: Theme): Paint | undefined {
  return boxFontConfiguration(theme) === undefined ? stereotypeBack(theme, 'activity', node.stereotype) : undefined;
}

/** A box's line: the stereotype's style (`FtileBox.java:146`, `withTOBECHANGED`), the merged `LineColor` (`:164`). */
export function actionBorderOf(node: Pick<ActivityNodeGeo, 'stereotype'>, theme: Theme): Paint {
  const tagged =
    boxFontConfiguration(theme) === undefined ? stereotypeLine(theme, 'activity', node.stereotype) : undefined;
  return tagged ?? actColors(theme).nodeBorder;
}

export function drawAction(ug: UGraphic, node: ActivityNodeGeo, theme: Theme): void {
  // `activityDiagram { activity { FontSize 12 } }` (plantuml.skin:361) --
  // the SAME value `tiles/gtile-action.ts` measured this box at, so the
  // renderer draws into exactly the space the sizer reserved.
  const actionSize = activityFontSize(theme, 'activity');
  drawRect(ug, node, {
    fill: actionFillOf(node, theme),
    stroke: actionBorderOf(node, theme),
    strokeWidth: activityLineThickness(theme, 'activity'),
    // `URectangle#build().rounded()` takes the resolved `RoundCorner`; the driver halves it, so `activityDiagram
    // { activity { RoundCorner 25 } }` (plantuml.skin:362) makes `rx` and `ry` 12.5.
    round: activityRoundCorner(theme, 'activity'),
    ...boxPaintExtras(theme),
  });
  // D5 Sheet spike (`FtileBox.java:178-181`); `drawActionLabel` doc.
  drawActionLabel(ug, node.label ?? '', theme, actionSize, node);
}

/** `BoxStyle#drawMeDebug` (`BoxStyle.java:141-145`): `URectangle.build(width, height)` under `HColors.BLUE`, thickness 2. */
function drawDebugBoxRect(ug: UGraphic, node: ActivityNodeGeo): void {
  drawRect(ug, node, { fill: 'none', stroke: '#00F', strokeWidth: 2 });
}

/** `FtileBox#drawU`'s `boxStyle.drawMe` (`FtileBox.java:222`): PLAIN is the
 *  rounded rectangle ({@link drawAction}); every other `BoxStyle`
 *  (`Stereogroup#getBoxStyle`, `BoxStyle.java:126-133`) draws its own
 *  outline (`activity-renderer-signal-shapes.ts`). */
function drawActionBox(ug: UGraphic, node: ActivityNodeGeo, skinTheme: Theme): void {
  // `FtileBox.create`'s ONE merged style (`activity-box-theme.ts`), the value `GtileAction` sized the box with.
  const theme = withInlineBoxColors(withActivityBox(skinTheme, node.boxStyle), node);
  if (node.emojiBox === true) {
    drawEmojiBox(ug, emojiBoxBlocks(node.label ?? '', theme), node, theme);
    return;
  }
  // `FtileBox.java:201-206`: `!option debug true` draws the tile's rectangle first, blue, 2px, unfilled.
  if (activityDebugOf(skinTheme)) drawDebugBoxRect(ug, node);
  const style = boxStyleName(node.stereotype);
  if (style === undefined) drawAction(ug, node, theme);
  else drawBoxStyleAction(ug, node, theme, style);
}

export function drawNote(ug: UGraphic, node: ActivityNodeGeo, theme: Theme): void {
  const { x, y, width: w, height: h } = node;
  const noteFill = noteFillOf(node, theme); // add4-T1c: a note's own `#color`
  const stroke = noteLineOf(node, theme); // `FtileWithNoteOpale.java:89,141`

  const spike = node.spikeTip;
  const paint = { fill: noteFill, stroke, strokeWidth: noteLineThickness(theme, node.stereotype) };
  // `Opale.java:122`: `polygon.setDeltaShadow(shadowing)` on the outline; the fold is a separate, unshadowed path.
  const bodyPaint = { ...paint, deltaShadow: noteShadowing(theme) };
  // `node.notePosition === 'left'` means the NOTE sits left of its target,
  // so the spike protrudes from the note's RIGHT edge (`getPolygonRight`);
  // `'right'` is the mirror (`getPolygonLeft`, spike on the LEFT edge).
  let body: UPath;
  if (spike !== undefined && node.notePosition === 'left') {
    body = noteBodySpikeRight(x, y, w, h, spike);
  } else if (spike !== undefined && node.notePosition === 'right') {
    body = noteBodySpikeLeft(x, y, w, h, spike);
  } else {
    body = noteBodyNormal(x, y, w, h);
  }
  // `Opale#drawU` (`:126`) draws the fold as its OWN filled `<path>`
  // unconditionally -- same shape whether or not the note has a spike.
  drawPath(ug, body, bodyPaint);
  drawPath(ug, noteFoldPath(x, y, w), paint);

  const label = node.label ?? '';

  // add3-T3d: `FtileWithNoteOpale.java:147-150` draws via the real creole
  // Sheet -- `drawNoteLabel`'s own doc.
  const labelTheme = withStereotypeFont(theme, node.stereotype, 'note'); // `FtileWithNoteOpale.java:137,142`
  drawNoteLabel(ug, label, labelTheme, { x, y, width: w, height: h }, { border: stroke, fill: noteFill });
}

/** The root `composite { LineColor black; BackgroundColor transparent;
 *  LineThickness 1.5 }` block (`plantuml.skin:364-368`) -- a `partition`/
 *  `package`/`rectangle`/`card`/`group` frame (`group-dispatch.ts`'s
 *  `GROUP_TYPES`, all mapped to ONE `composite` SName by `FromSkinparam
 *  ToStyle.java:131-132`'s `PartitionBorderColor`/`PartitionBackground
 *  Color` converts). `node.kind` had no case here at all, so every group/
 *  partition fell through `drawNode`'s `default:` fallback and drew the
 *  generic node fill/border instead (T2f mechanism 6, `caciva-80-
 *  kene990`: ours `fill="#F1F1F1" stroke="#181818"`, jar `fill="none"
 *  stroke="#000"`). No `skinparam Partition*Color` override hook exists
 *  yet (would need a `core/theme-graph-colors-b.ts` field, out of this
 *  task's write-set) -- the plain default is drawn unconditionally, which
 *  is also what every cohort row needs (none sets that skinparam).
 *  T3g (family PART): the title tab + text now draw too, ported in
 *  `activity-renderer-composite.ts` (this file was at the line cap) --
 *  this is a one-line delegate so existing callers are unchanged. */
function drawComposite(ug: UGraphic, node: ActivityNodeGeo, theme: Theme): void {
  drawCompositeFrame(ug, node, theme);
}

/** What draws one kind of node. */
type NodeDrawer = (ug: UGraphic, node: ActivityNodeGeo, theme: Theme) => void;

const drawNothing: NodeDrawer = () => undefined;

/** An unknown kind: a plain rect as a fallback. */
function drawUnknown(ug: UGraphic, node: ActivityNodeGeo, theme: Theme): void {
  const c = actColors(theme);
  drawRect(ug, node, { fill: c.nodeFill, stroke: c.nodeBorder });
}

const NODE_DRAWERS: Readonly<Record<string, NodeDrawer>> = {
  start: drawStart,
  stop: drawStop,
  end: drawEnd,
  action: drawActionBox,
  // `break` is a flow-control marker: it has no visible glyph in upstream
  // PlantUML. The layout still places a zero-area anchor for edge routing.
  break: drawNothing,
  'repeat-start': drawDiamond,
  'fork-bar': drawBar,
  'join-bar': drawBar,
  'split-bar': drawSplitLine,
  'split-join-bar': drawSplitLine,
  // T3k/add3-T3c: see `drawIfSplitShape`'s own doc comment (`activity-renderer-if-shapes.ts`).
  'if-split': drawIfSplitShape,
  'repeat-cond': drawIfSplitShape,
  // `FtileWhile.create` picks diamond1 by conditionStyle exactly as an
  // if does: INSIDE_HEXAGON -> FtileDiamondInside, INSIDE_DIAMOND ->
  // FtileDiamondSquare, EMPTY_DIAMOND -> FtileDiamond
  // (`vcompact/FtileWhile.java:130-140`); same shape dispatch as above.
  'while-header': drawIfSplitShape,
  // add4-T2d: a switch's diamond2 is an `FtileDiamondInside` hexagon
  // (`FtileFactoryDelegatorSwitch.java:159-160`), not `FtileDiamond`'s
  // rhombus -- `walk-switch.ts#SWITCH_DIAMOND_SHAPE`.
  'if-merge': (ug, node, theme) =>
    node.diamondShape === 'inside' ? drawHexagonPolygon(ug, node, theme) : drawIfMerge(ug, node, theme),
  'if-label': drawIfLabel,
  'if-own-label': drawHexagonOwnLabel,
  note: drawNote,
  group: drawComposite,
  partition: drawComposite,
  spot: drawSpot,
  // `FtileEmpty#drawU` is empty -- `ast.ts`'s own doc.
  label: drawNothing,
  goto: drawNothing,
};

export function drawNode(ug: UGraphic, node: ActivityNodeGeo, documentTheme: Theme): void {
  // aar-T6b: the diamonds of an `if`/`while`/`repeat` read the builder current at its opener.
  const theme = openerBuilderTheme(node, documentTheme);
  const draw = Object.hasOwn(NODE_DRAWERS, node.kind) ? NODE_DRAWERS[node.kind]! : drawUnknown;
  drawOwned(ug, node.xdotOwner, node, () => draw(ug, node, theme));
}

// ---------------------------------------------------------------------------
// Edge renderer
// ---------------------------------------------------------------------------
