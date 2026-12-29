/**
 * Shared per-line text measurement for the description engine's leaf sizing.
 *
 * Split out of `leaf-sizing.ts` to keep that file under the project's
 * 500-line cap (S1L-a). These are the primitives every per-symbol sizing
 * rule in `leaf-sizing.ts` composes — display-line width, text-block height,
 * creole horizontal-rule classification, and the `<img>`/`<$sprite>` inline
 * atom contributions — with no per-symbol geometry of their own.
 *
 * The load-bearing invariant here is sizer<->renderer lock-step: width and
 * HR classification both route through the SAME `buildLineAtoms` /
 * `classifyStripeLine` the leaf renderer draws with
 * (creole-lexer-unification ADR-1), so measured box and drawn ink cannot
 * drift apart.
 */

import type { StringMeasurer, FontSpec } from '../../measurer.js';
import { type SpriteDimsLookup } from '../../creole-atoms.js';
import { measureInlineAtom } from '../../creole-atoms-measure.js';
import { buildLineAtoms } from '../../klimt/creole/legacy/StripeSimple.js';
import { getFont, type FontConfiguration } from '../../klimt/shape/UText.js';
import type { CreoleAtom } from '../../klimt/creole/atom/Atom.js';
import { SPACE_ATOM_HEIGHT } from '../../klimt/creole/atom/AtomSpace.js';
import { emojiSquareDim } from '../../klimt/creole/atom/AtomEmoji.js';
import { ATOM_TEXT_MIN_HEIGHT, layoutLineThroughSea, measurerSeaLineOps, verticalAtomBox } from './creole-sea-line.js';
import { JAR_DEFAULT_TEXT_COLOR } from '../../decoration/symbol/usymbol-resolve.js';
import { manageGuillemet, type GuillemetPair } from '../../text/Guillemet.js';

/** Number of display lines (upstream text block splits on hard newlines).
 *  An EMPTY display has NO lines, not one blank one: `node C [ ]` draws a box
 *  of pure margin, 30px tall against our 44px when the empty body was billed
 *  a 14px line (balomu-94-kegi822 / xocodo-09-nuxi647, S1L-e). A display of
 *  one SPACE is still a line — only zero length is empty. */
export function lineCount(display: string): number {
  return display === '' ? 0 : display.split('\n').length;
}

/** A creole horizontal-rule line (`----`/`====`/`....`) renders as a thin
 *  separator, not a text line. Height verified 8px vs the deterministic oracle
 *  (`node [ foo1 ==== foo2 ]` = 14 + 8 + 14 + 30 margin = 66px); a fixed 8px
 *  across styles (S1L-b ADR-4 — no per-style split needed). */
export const CREOLE_HR_HEIGHT = 8;

/** Base `FontConfiguration` built from a `FontSpec` solely to drive
 *  `buildLineAtoms`' tag-stripping (creole-lexer-unification ADR-3): family
 *  + size carry over, styles start empty, color is the jar's default text
 *  fill. No font FIDELITY is needed here — width is font-agnostic in the
 *  deterministic width table (S1L-b ADR-2), so this shim only needs to be
 *  well-formed, not visually accurate. */
export function baseFontConfiguration(fontSpec: FontSpec): FontConfiguration {
  return { family: fontSpec.family, size: fontSpec.size, color: JAR_DEFAULT_TEXT_COLOR, styles: new Set() };
}

// ---------------------------------------------------------------------------
// `Sea`-placed line layout (SI30 T3, `decisions.md#D2`) — the seam the CLASS
// engine's member/note text consumes.
// ---------------------------------------------------------------------------

/** One atom's resolved font/placement on its line. Parallel to
 *  {@link LeafTextLineLayout.atoms}, so a caller that already has the atom
 *  list (every class text path builds it with `buildLineAtoms`) can index
 *  straight into it. */
export interface LeafTextAtomPlacement {
  /** The atom's EFFECTIVE font size: `getFont(atom.font).size` for a text
   *  atom (`FontConfiguration.java:98-104` — muted by 3 for `<sup>`/`<sub>`,
   *  unchanged for NORMAL), and the ambient size for a non-text atom, which
   *  is what scales it (`creole-atoms-measure.ts#measureInlineAtom`). */
  readonly size: number;
  /** Baseline offset from the line's NORMAL baseline (`Sea`): draw at
   *  `lineTop + height - atom.font.size/4.5 + dy`, the formula
   *  `class/renderer-note.ts:263` already uses plus this correction. 0 for
   *  every atom of an all-NORMAL line, and for non-text atoms (which have
   *  no baseline — their box IS their placement). */
  readonly dy: number;
}

/** One creole line's `Sea` geometry (`SheetBlock1.java:130-152`). */
export interface LeafTextLineLayout {
  /** `buildLineAtoms`' own atom sequence, in source order. */
  readonly atoms: readonly CreoleAtom[];
  /** Parallel to {@link atoms}. */
  readonly placements: readonly LeafTextAtomPlacement[];
  /** `Sea#getWidth` — the x-cursor sum over EVERY atom, text and inline
   *  alike (i.e. `lineTextMetrics().width + inlineAtomWidth()` in one). */
  readonly width: number;
  /** `Sea#getHeight` — grows for a raised `<sup>` or a hanging emoji. */
  readonly height: number;
}

/** `Atom#calculateDimension` for this seam: the measurer's own box at the
 *  atom's EFFECTIVE font, floored at `AtomText#calculateDimensionSlow`'s own
 *  10px (`AtomText.java:178-179`). Tab stops (`AtomText.java:239-256`) are
 *  deliberately absent — no class/description text path has ever measured
 *  them (only the state seam, `creole-text-lines.ts#runTextWidth`, ports
 *  that loop), and adding one here would move boxes this task must leave
 *  byte-identical. */
function leafAtomDim(
  atom: CreoleAtom,
  fontSpec: FontSpec,
  measurer: StringMeasurer,
  sprites: SpriteDimsLookup | undefined,
): { width: number; height: number } {
  if (atom.kind === 'text') {
    const dim = measurer.measure(atom.text, { ...fontSpec, size: getFont(atom.font).size });
    return { width: dim.width, height: Math.max(dim.height, ATOM_TEXT_MIN_HEIGHT) };
  }
  if (atom.kind === 'inline') return measureInlineAtom(atom.atom, sprites, fontSpec.size);
  // `AtomEmoji#calculateDimensionSlow` VERBATIM (`AtomEmoji.java:57-59`) —
  // the square, never `emojiBoxDim`'s pre-combined line height: `Sea`
  // derives the hang from the atom's own altitude (`AtomEmoji.ts`).
  if (atom.kind === 'emoji') return emojiSquareDim(atom.factor);
  if (atom.kind === 'space') return { width: atom.width, height: SPACE_ATOM_HEIGHT };
  // `AtomVerticalTexts#calculateDimensionSlow` (`AtomVerticalTexts.java:54-64`).
  if (atom.kind === 'vertical') {
    return verticalAtomBox(atom.lines, (sub) => leafAtomDim(sub, fontSpec, measurer, sprites));
  }
  // `latex` is measured through a separate LaTeX path, not this atom stream
  // — the same divergence `creoleVisibleText` below already documents.
  return { width: 0, height: 0 };
}

/**
 * One display line's atoms, laid out through the real `Sea`
 * (`SheetBlock1.java:130-152` with the stripe's stacking `y` at 0) — the
 * per-atom `{size, dy}` + line height the CLASS engine's member and note
 * text draw with (SI30 `decisions.md#D2/#D3`).
 *
 * Additive: no pre-existing export changes behavior, and for an all-NORMAL
 * line every `dy` is 0 and every `size` is the size that path already used,
 * so a consumer adopting this reproduces its current output exactly.
 */
export function leafTextLineLayout(
  line: string,
  fontSpec: FontSpec,
  measurer: StringMeasurer,
  sprites?: SpriteDimsLookup,
  guillemet?: GuillemetPair,
): LeafTextLineLayout {
  const built = buildLineAtoms(manageGuillemet(line, guillemet), baseFontConfiguration(fontSpec));
  const layout = layoutLineThroughSea(
    built.atoms,
    measurerSeaLineOps(fontSpec, measurer, (atom) => leafAtomDim(atom, fontSpec, measurer, sprites)),
  );
  const placements = built.atoms.map((atom, i) => ({
    size: atom.kind === 'text' ? getFont(atom.font).size : fontSpec.size,
    dy: layout.dy[i] as number,
  }));
  return { atoms: built.atoms, placements, width: layout.width, height: layout.height };
}

/** Visible (glyph-bearing) text of a creole line: routes through the SAME
 *  shared "line -> visible atoms" lexer the renderer draws with
 *  (`StripeSimple.ts#buildLineAtoms`, creole-lexer-unification ADR-1) rather
 *  than the separate `parseCreole` lexer this sizer used to call — the two
 *  disagreed on unclosed/`:`-variant tags, sizing wider than the renderer's
 *  actual ink. Concatenating every `'text'`-kind atom's own text mirrors what
 *  the renderer actually draws as glyphs. `'inline'` (`<img>`/`<$sprite>`)
 *  and `'latex'` atoms are recognized (and consumed) by the same unified
 *  scan and so are NOT part of the returned text — their own width is
 *  restored separately by `inlineAtomWidth` below (D9 parity: the shared
 *  lexer's atom recognition must not silently drop an `<img>`/`<$sprite>`
 *  atom's width the way a plain text-only concatenation would). The
 *  deterministic `WidthTableMeasurer` is weight-agnostic (bold == normal
 *  advance widths), so summing plain text at the base font is exact against
 *  the oracle. */
export function creoleVisibleText(line: string, fontSpec: FontSpec): string {
  const built = buildLineAtoms(line, baseFontConfiguration(fontSpec));
  let text = '';
  for (const atom of built.atoms) {
    if (atom.kind === 'text') text += atom.text;
  }
  return text;
}
