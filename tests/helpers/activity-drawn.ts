/**
 * The activity engine's drawing calls as markup, for unit tests.
 *
 * The engine draws on a `UGraphic` (`src/diagrams/activity/activity-ug.ts`);
 * a test wants the SVG of one call. {@link drawnMarkup} opens the same
 * graphic the SVG export opens, runs a drawing on it and returns what it
 * serialised. Each `renderX(...)` here is `drawX(ug, ...)` through it.
 */
import { Fore } from '../../src/core/klimt/Fore.js';
import type { UChange } from '../../src/core/klimt/UChange.js';
import type { UGraphic } from '../../src/core/klimt/UGraphic.js';
import { UTranslate } from '../../src/core/klimt/UTranslate.js';
import { FontStack } from '../../src/core/klimt/font/FontStack.js';
import { UFont } from '../../src/core/klimt/font/UFont.js';
import type { TextBlock } from '../../src/core/klimt/shape/TextBlock.js';
import { UCenteredCharacter } from '../../src/core/klimt/shape/UCenteredCharacter.js';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import { PLAIN_SPOT_FONT_SIZE } from '../../src/core/spot-glyph-plain-data.js';
import { resolveTheme } from '../../src/core/theme.js';
import type { Theme } from '../../src/core/theme.js';
import { drawActionLabel } from '../../src/diagrams/activity/activity-creole-sheet.js';
import { drawBar, drawSplitLine } from '../../src/diagrams/activity/activity-renderer-bars.js';
import { drawComposite } from '../../src/diagrams/activity/activity-renderer-composite.js';
import {
  drawHexagonOwnLabel,
  drawHexagonPolygon,
  drawIfMerge,
} from '../../src/diagrams/activity/activity-renderer-if-shapes.js';
import {
  drawAction,
  drawDiamond,
  drawEnd,
  drawNode,
  drawNote,
  drawSpot,
  drawStart,
  drawStop,
} from '../../src/diagrams/activity/activity-renderer-shapes.js';
import { drawBoxStyleAction } from '../../src/diagrams/activity/activity-renderer-signal-shapes.js';
import { drawSwimlaneChrome, drawSwimlaneTitles } from '../../src/diagrams/activity/activity-renderer-swimlanes.js';
import { withActivityMeasurer } from '../../src/diagrams/activity/activity-string-bounder.js';
import { drawNodesDispatchingGotos } from '../../src/diagrams/activity/activity-renderer-terminals.js';
import { drawDiamondTestLabel } from '../../src/diagrams/activity/activity-text-sheet-diamond.js';
import { drawActivityTextBlock, openActivityGraphic } from '../../src/diagrams/activity/activity-ug.js';

/** What `draw` puts on a fresh activity graphic for `theme`: the content markup, any `<back:>` defs leading it. */
export function drawnMarkup(theme: Theme, draw: (ug: UGraphic) => void): string {
  const graphic = openActivityGraphic(theme);
  draw(graphic.ug);
  return graphic.finish().body;
}

/** A drawing call whose second argument is its theme, as a function returning its markup. */
function markupOf<A extends [unknown, Theme, ...unknown[]]>(
  draw: (ug: UGraphic, ...args: A) => void,
): (...args: A) => string {
  return (...args) => drawnMarkup(args[1], (ug) => draw(ug, ...args));
}

export const renderAction = markupOf(drawAction);
export const renderActionLabel = markupOf(drawActionLabel);
export const renderBar = markupOf(drawBar);
export const renderBoxStyleAction = markupOf(drawBoxStyleAction);
export const renderComposite = markupOf(drawComposite);
export const renderDiamond = markupOf(drawDiamond);
export const renderDiamondTestLabel = markupOf(drawDiamondTestLabel);
export const renderEnd = markupOf(drawEnd);
export const renderHexagonOwnLabel = markupOf(drawHexagonOwnLabel);
export const renderHexagonPolygon = markupOf(drawHexagonPolygon);
export const renderIfMerge = markupOf(drawIfMerge);
export const renderNode = markupOf(drawNode);
export const renderNodesDispatchingGotos = markupOf(drawNodesDispatchingGotos);
export const renderNote = markupOf(drawNote);
export const renderSplitLine = markupOf(drawSplitLine);
export const renderSpot = markupOf(drawSpot);
export const renderStart = markupOf(drawStart);
export const renderStop = markupOf(drawStop);
export const renderSwimlaneChrome = markupOf(drawSwimlaneChrome);
export const renderSwimlaneTitles = markupOf(drawSwimlaneTitles);

/** One text block drawn with its top-left at `at`, in the block's own font family. */
export function renderActivityTextBlock(
  tb: TextBlock,
  at: { readonly x: number; readonly y: number },
  theme: Theme,
  fc: { readonly family: string },
  changes: readonly UChange[] = [],
): string {
  return drawnMarkup(theme, (ug) => drawActivityTextBlock(ug, tb, at, fc.family, changes));
}

const GLYPH_PATH_D = /<path d="([^"]+)"/;

/**
 * The outline the SVG driver draws for a `UCenteredCharacter` of `letter` centred on (`cx`, `cy`) in the root font
 * (plain SansSerif 14, an activity spot's), or `undefined` when it draws none.
 */
export function spotGlyphPath(letter: string, cx: number, cy: number): string | undefined {
  const theme = withActivityMeasurer(resolveTheme('default'), new DeterministicMeasurer());
  const font = new UFont(FontStack.build(FontStack.SANS_SERIF), undefined, PLAIN_SPOT_FONT_SIZE);
  const markup = drawnMarkup(theme, (ug) =>
    ug.apply(new Fore('#000')).apply(new UTranslate(cx, cy)).draw(new UCenteredCharacter(letter, font)),
  );
  return GLYPH_PATH_D.exec(markup)?.[1];
}
