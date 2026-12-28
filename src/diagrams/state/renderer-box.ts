/**
 * The text emitter state's own drawings share: a composite's title and entry/exit zone
 * (`renderer-composite-box.ts`) and a note's lines (`renderer-note.ts`), each line at the x its block gives it, the
 * first baseline at the given y, table stripes included (`renderer-box-runs.ts`). Core draws every leaf box (#303).
 */
import { stateNameFontSizeOf } from '../../core/state-style-facts.js';
import type { StateTextLine } from './state-geo-types.js';
import { renderStateRuns, renderStateTable, type TableRuleStroke } from './renderer-box-runs.js';
// stdd T5a: the run/table emitters moved to `renderer-box-runs.ts`; every importer is unchanged.
export { renderStateRuns, renderStateTable } from './renderer-box-runs.js';
import type { Theme } from '../../core/theme.js';
// G1/G8/G23 (mission state-declared-size-fix): the renderer draws the SAME
// styled runs / table the sizer measured -- see `state-sizing-creole.ts`.
import type { FontFace } from '../../core/klimt/shape/UText.js';
import type { Paint } from '../../core/paint.js';
import { styledLines } from './state-sizing-creole.js';
import { textAscent, stateFontFamily } from './state-render-colors.js';
import { type StateZoneText } from './state-box-style.js';
import { isOOSymbolStereotype, renderOOSymbol } from './renderer-box-symbol.js';

export { isOOSymbolStereotype, renderOOSymbol };

export function renderStateTextLines(
  lines: readonly StateTextLine[],
  xForLine: (ln: StateTextLine) => number,
  startY: number,
  theme: Theme,
  // The zone's text colour, `skinparam stateFontColor<<X>>` included
  // (`state-box-style.ts#StateZoneText`).
  // Defaults to jar's own hardcoded `#000000` label-text default (every
  // pre-S15 call site's unchanged behavior).
  opts: {
    readonly fill?: string;
    readonly fontSize?: number;
    /** ssq T7: the zone's family; the theme's state family when absent. */
    readonly fontFamily?: string;
    readonly back?: Paint;
    readonly fontWeight?: '700';
    /** The zone font's face (`StateZoneText.fontFace`). */
    readonly fontFace?: FontFace | undefined;
    /** stdd T5a -- see `renderStateTable`'s `ruleStroke`. */
    readonly tableRuleStroke?: TableRuleStroke;
  } = {},
): string {
  const fontSize = opts.fontSize ?? stateNameFontSizeOf(theme);
  const fontFamily = opts.fontFamily ?? stateFontFamily(theme);
  const style = {
    fontFamily,
    fill: opts.fill ?? '#000000',
    ...(opts.back !== undefined ? { back: opts.back } : {}),
    ...(opts.fontWeight !== undefined ? { fontWeight: opts.fontWeight } : {}),
    ...(opts.fontFace !== undefined ? { fontFace: opts.fontFace } : {}),
  };
  const ascent = textAscent(fontSize);
  let out = '';
  let lineTop = startY - ascent;
  for (const ln of styledLines(lines, fontSize)) {
    const height = ln.height === 0 ? fontSize : ln.height;
    if (ln.table !== undefined) {
      out += renderStateTable(ln.table, xForLine(ln), lineTop + TABLE_STRIPE_MARGIN_Y, {
        fontFamily,
        fontSize,
        ...(opts.fontFace !== undefined ? { fontFace: opts.fontFace } : {}),
        fill: style.fill,
        ascent,
        ...(opts.tableRuleStroke !== undefined ? { ruleStroke: opts.tableRuleStroke } : {}),
      });
      lineTop += height;
      continue;
    }
    out += renderStateRuns(ln.runs, xForLine(ln), lineTop, height, style);
    lineTop += height;
  }
  return out;
}

/** One zone's text: its paint, size, family and face. */
export function zoneTextOpts(zone: StateZoneText): {
  fill: string;
  fontSize: number;
  fontFamily: string;
  fontFace?: FontFace;
} {
  const { fill, fontSize, fontFamily, fontFace } = zone;
  return { fill, fontSize, fontFamily, ...(fontFace === undefined ? {} : { fontFace }) };
}

/** `StripeTable`'s own `new AtomWithMargin(table, 2, 2)`
 *  (`StripeTable.java:82`) -- the grid starts `marginY1` below the stripe's
 *  own top edge. Duplicated from `state-sizing-creole.ts#TABLE_MARGIN_Y`,
 *  this codebase's established per-module constant convention (see
 *  `SDL_MARGIN` above). */
const TABLE_STRIPE_MARGIN_Y = 2;
