/**
 * Per-line word-wrap for class-engine edge labels: `wrapPlainTextLine`, and
 * (cdd7 T2b) the multi-line main label's wrapped rows/anchors
 * (`wrappedLabelRows`, `multiLineLabelAnchorWrapped`) plus the shared
 * creole-shorthand strip they and the reservation run.
 *
 * Split out of `class-layout-edge-labels.ts` (2026-08-16, mission
 * `edge-label-box-backlog` T12b) purely to keep that file under this
 * project's 500-line cap WITHOUT trimming any upstream-citation comment --
 * this function is a standalone algorithm with no dependency on the
 * `Relationship`/edge-attrs functions that stayed behind, so this is a pure
 * move: no behavior differs from the original inline code. Precedent:
 * `core/klimt/creole/DisplayNewlines.ts`, split out of `Display.ts` for the
 * identical reason. `class-layout-edge-labels.ts` re-exports the symbol
 * here so no external import path changes.
 *
 * Mission `shared-seam-extraction` T1 retired this file's OTHER two
 * exports, `splitEdgeLabelLines`/`resolveLabelEscape` -- an independent
 * re-derivation of `Display#getWithNewlines`'s escape scan
 * (`klimt/creole/Display.java:262-346`) that `core/klimt/creole/
 * DisplayNewlines.ts#splitDisplayLines` already ports faithfully. Every
 * former caller now imports that adapter directly; `wrapPlainTextLine`
 * (below) is NOT a `Display` port (word-wrap is a Fission/`MaximumWidth`
 * concern, not a newline-escape concern) and stays here unchanged.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/creole/Display.java
 */
import type { FontSpec, StringMeasurer } from '../../core/measurer.js';
import { getSplitted } from '../../core/klimt/creole/Fission.js';
import type { CreoleAtom } from '../../core/klimt/creole/atom/Atom.js';
import { applyGuillemet, stripCreoleMarkup } from '../../core/edge-label-box.js';
import { resolveTextEscapes } from '../../core/text-escapes.js';
import { atomTextLineHeight } from './class-stereotype-layout.js';
import type { LabelAnchorContext } from './class-edge-label-anchor.js';
import { stripEdgeLabelVisibility, type EdgeLabelVisibility } from './class-edge-visibility.js';
import { splitDisplayLines } from '../../core/klimt/creole/DisplayNewlines.js';

/**
 * G2 N65 item 35: word-wraps ONE already-`\\n`/`\\l`/`\\r`-split line
 * (`splitDisplayLines`'s own output, `core/klimt/creole/DisplayNewlines.ts`)
 * via the SAME Fission engine E2r built for description word-wrap
 * (`Fission.ts#getSplitted`) -- upstream mirror:
 * `EntityImageClassHeader.java:108`'s `Display#create8(..., styleHeader
 * .wrapWidth())` call runs `Fission#getSplitted` on EACH already-newline-
 * split `CharSequence` independently (`Display.getWithNewlines` splits
 * first, `create8` wraps each resulting line second -- the two mechanisms
 * compose, never interact). A classifier header carries no creole markup
 * today (item 48, unattempted -- a header's `**bold**`/`<color:>` runs
 * render as literal text, not interpreted), so this wraps a SINGLE
 * synthetic plain-text `CreoleAtom` per line rather than a real multi-atom
 * sequence -- `getSplitted`'s own word-boundary scan (`Neutron
 * .getNeutronTypeFromChar`) operates identically on a lone text atom either
 * way. `maxWidth<=0` (no `MaximumWidth` cascade in effect) short-circuits to
 * `[text]`, byte-identical to pre-item-35 behavior.
 */
export function wrapPlainTextLine(
  text: string,
  fontSpec: { readonly family: string; readonly size: number },
  maxWidth: number,
  measurer: StringMeasurer,
): readonly string[] {
  if (maxWidth <= 0) return [text];
  return splitPlainTextAtoms(text, fontSpec, maxWidth, measurer).map((line) => line.join(''));
}

/** {@link wrapPlainTextLine} before its per-line join: each physical line's
 *  atom texts -- `Fission#getSplitted` rebuilds every line from neutrons
 *  (`klimt/creole/Fission.java:63-101`), so a word and a space are separate
 *  atoms even on a line that did not break. `maxWidth<=0` = `[[text]]`
 *  (`Fission.java:65-66`, the whole stripe unchanged). */
export function splitPlainTextAtoms(
  text: string,
  fontSpec: { readonly family: string; readonly size: number },
  maxWidth: number,
  measurer: StringMeasurer,
): readonly (readonly string[])[] {
  if (maxWidth <= 0) return [[text]];
  const atom: CreoleAtom = {
    kind: 'text',
    text,
    font: { family: fontSpec.family, size: fontSpec.size, color: null, styles: new Set() },
  };
  const wrapped = getSplitted([atom], maxWidth, (a) =>
    a.kind === 'text' ? measurer.measure(a.text, fontSpec).width : 0,
  );
  return wrapped.map((lineAtoms) => lineAtoms.filter((a) => a.kind === 'text').map((a) => a.text));
}

/**
 * cdd7-T1b (xuloxo-85-vibu502): creole shorthand `stripCreoleMarkup`
 * (`core/edge-label-box.ts`) doesn't reach -- `**bold**`/`//italic//`
 * (`FontStyle.java:207-224`'s `getUbrexCreoleSyntax`), active even in
 * `CreoleMode.SIMPLE_LINE` (the edge-label mode, `SvekEdge.java:298-299`):
 * `CommandCreoleBuilder`'s constructor (`klimt/creole/legacy/
 * CommandCreoleBuilder.java`) adds BOLD's and ITALIC's creole form
 * UNCONDITIONALLY, unlike UNDERLINE's `__`, which is FULL-mode-only (this
 * port's `<U>` precedent, `rimeca-17-gice904`, stays on the XML-tag path
 * `stripCreoleMarkup` already handles). C4's `Rel(...)` template emits
 * `**Label**`/`//[Optional Technology]//` for xuloxo's relationship label.
 * Local to the class edge-label measure/anchor pair (not folded into the
 * SHARED `stripCreoleMarkup`) to avoid changing every other consumer
 * (state/sequence/description engines) for a class-edge-label-only need.
 * Non-greedy (`.*?`) and unclosed-safe: an unmatched `**`/`//` leaves the
 * text (and its own literal marker) untouched, matching `RegExp#test`/
 * `#replace` finding no pair to act on.
 */
const BOLD_MARK = /\*\*(.*?)\*\*/g;
const ITALIC_MARK = /\/\/(.*?)\/\//g;

export function stripCreoleShorthand(text: string): { text: string; bold: boolean; italic: boolean } {
  const bold = BOLD_MARK.test(text);
  BOLD_MARK.lastIndex = 0;
  const italic = ITALIC_MARK.test(text);
  ITALIC_MARK.lastIndex = 0;
  const stripped = text.replace(BOLD_MARK, '$1').replace(ITALIC_MARK, '$1');
  return { text: stripped, bold, italic };
}

/**
 * S-8 (cdd2-T7, vuresa-33-kumu160): `<b>...</b>` (creole BOLD), the same tag
 * family {@link stripCreoleMarkup} strips -- detected BEFORE stripping so a
 * per-line bold flag survives for {@link multiLineLabelAnchor}'s caller to
 * apply `font-weight="700"`. T1b (xuloxo-85-vibu502): {@link
 * stripCreoleShorthand} (`class-edge-label-measure.ts`) covers the SAME
 * BOLD, plus ITALIC, for `**`/`//` shorthand -- its own strip IS the
 * italic detector, so it is not re-implemented here.
 */
const BOLD_TAG_RE = /<\/?b(?::[^>]*|\s[^>]*)?>/i;

/** `core/edge-label-box.ts#stripCreoleMarkup`'s own `u` alternative, tested
 *  before the strip so the render side can still draw the underline
 *  (`rimeca-17-gice904`, `<U>agregation</U>`). Presence anywhere on the
 *  line underlines the whole line; a partial run has no corpus fixture. */
export const UNDERLINE_TAG = /<\/?u(?:[:\s][^>]*)?>/i;

/** The stripped text plus per-line bold/italic/underline flags of a `\\n`-split edge
 *  label -- the `stripCreoleShorthand` -> `applyGuillemet` ->
 *  `stripCreoleMarkup` -> `resolveTextEscapes` pipeline the DOT reservation
 *  (`class-edge-label-measure.ts#computeMeasuredLabelAttrs`) also runs, so
 *  ink and box cannot drift. Moved out of `class-edge-label-anchor.ts
 *  #multiLineLabelAnchor` (cdd7 T2b) for {@link multiLineLabelAnchorWrapped}. */
export function stripLabelLines(lines: readonly string[]): {
  stripped: string[];
  bold: boolean[];
  italic: boolean[];
  underline: boolean[];
} {
  const shorthand = lines.map(stripCreoleShorthand);
  return {
    stripped: shorthand.map((s) => resolveTextEscapes(stripCreoleMarkup(applyGuillemet(s.text)))),
    bold: lines.map((l, i) => BOLD_TAG_RE.test(l) || shorthand[i]!.bold),
    italic: shorthand.map((s) => s.italic),
    underline: lines.map((l) => UNDERLINE_TAG.test(l)),
  };
}

/** One physical row of a wrapped label: its atoms, their widths, and the
 *  logical line's bold/italic/underline flags. */
export interface WrappedRow {
  readonly atoms: readonly string[];
  readonly widths: readonly number[];
  readonly width: number;
  readonly bold: boolean;
  readonly italic: boolean;
  readonly underline: boolean;
}

/** The physical rows of a stripped multi-line label wrapped at `maxWidth`
 *  (`Display#create0` -> `Sheet` -> `Fission#getSplitted` per stripe,
 *  `SvekEdge.java:288-299`). Shared by the reservation and the anchor. */
export function wrappedLabelRows(
  lines: readonly string[],
  font: FontSpec,
  maxWidth: number,
  measurer: StringMeasurer,
): WrappedRow[] {
  const { stripped, bold, italic, underline } = stripLabelLines(lines);
  return stripped.flatMap((text, i) =>
    splitPlainTextAtoms(text, font, maxWidth, measurer).map((split) => {
      // `StripeSimple#getAtoms` (`StripeSimple.java:124-128`): a stripe with no atom (an empty line) gets one space.
      const atoms = split.every((a) => a === '') ? [' '] : split;
      const widths = atoms.map((t) => measurer.measure(t, font).width);
      const flags = { bold: bold[i]!, italic: italic[i]!, underline: underline[i]! };
      return { atoms, widths, width: widths.reduce((s, w) => s + w, 0), ...flags };
    }),
  );
}

/**
 * cdd7 T2b (xuloxo-85-vibu502): `multiLineLabelAnchor`
 * (`class-edge-label-anchor.ts`) under a label wrap width -- `SvekEdge.java
 * :288-299` hands `create0` `arrowStyle.wrapWidth()` else
 * `skinParam.maxMessageSize()`. One anchor per ATOM (`StripeSimple`'s
 * per-atom `drawU`): the rows stack at the line height, each aligned inside
 * the widest row, atoms advancing by their own width -- the SAME block
 * geometry `multiLineLabelAnchor` uses, which this reduces to exactly at
 * `maxWidth <= 0` (one atom per logical line). Jar: xuloxo's `[Optional`,
 * ` `, `Technology]` on one row. The wrap width is `ctx.maxWidth`.
 */
export function multiLineLabelAnchorWrapped(
  lines: readonly string[],
  align: 'center' | 'left' | 'right',
  ctx: LabelAnchorContext,
): Array<{ text: string; x: number; y: number; width: number } & RowFlags> {
  const { center, measurer, labelFont: font } = ctx;
  const rows = wrappedLabelRows(lines, font, ctx.maxWidth ?? 0, measurer);
  const blockWidth = Math.max(...rows.map((r) => r.width));
  const blockLeft = center.x - Math.floor(blockWidth) / 2;
  const firstLine = rows[0]?.atoms.join('') ?? '';
  const baselineOffset = font.size - measurer.getDescent(font, firstLine);
  const lineHeight = atomTextLineHeight(font.size);
  const totalHeight = rows.length * lineHeight;
  const blockTop = center.y - totalHeight / 2;
  return rows.flatMap((row, r) => {
    let x = blockLeft + rowOffset(align, blockWidth, row.width);
    return row.atoms.map((text, i) => {
      const width = row.widths[i]!;
      const anchor = { text, x, y: blockTop + baselineOffset + r * lineHeight, width, ...rowFlags(row) };
      x += width;
      return anchor;
    });
  });
}

/** `TextBlockVertical#drawU`'s per-block `dx` (`klimt/shape/TextBlockVertical
 *  .java:91-98`), as `multiLineLabelAnchor` applies it. */
export function rowOffset(align: 'center' | 'left' | 'right', total: number, own: number): number {
  return align === 'left' ? 0 : align === 'right' ? total - own : (total - own) / 2;
}

/** The faces a label row draws in, each present only when set. */
export interface RowFlags {
  readonly bold?: true;
  readonly italic?: true;
  readonly underline?: true;
}

export function rowFlags(row: Pick<WrappedRow, 'bold' | 'italic' | 'underline'>): RowFlags {
  return {
    ...(row.bold ? { bold: true as const } : {}),
    ...(row.italic ? { italic: true as const } : {}),
    ...(row.underline ? { underline: true as const } : {}),
  };
}

/** `class-edge-label-attach.ts#attachEdgeLabel`'s text: the display lines, their alignment, the
 *  stripped visibility modifier and the lines as drawn. */
export function drawnLabelLines(
  raw: string,
  classAttributeIconSize: number | undefined,
): { splitLines: readonly string[]; align: 'center' | 'left' | 'right'; vis: EdgeLabelVisibility; lines: string[] } {
  // M4 cause C (T12b follow-on, `.agent-notes/m4-single-line-width.md`):
  // rewrite `<<x>>` -> `«x»` ONCE, here, before any of the three branches
  // below read the label -- upstream RENDERS the guillemet-rewritten text,
  // not just measures it (`Display.manageGuillemet` returns the rewritten
  // `Display`; `SvekEdge`'s `labelOnly` block, which BOTH sizes the DOT
  // reservation AND draws the glyphs, is built from that single rewritten
  // copy -- `SvekEdge.java:302,440-445,956-980`; there is no second,
  // unrewritten copy anywhere upstream). `class-layout-edge-labels.ts
  // #computeMeasuredLabelAttrs` sizes the DOT box from the SAME
  // `applyGuillemet` (`core/edge-label-box.ts`) applied to the SAME
  // `rel.label` -- calling the one shared, pure, deterministic function
  // from both sites cannot drift: identical input always yields identical
  // output. Unlike M4 causes A/B (the visibility-char strip), which T12a
  // deliberately left OUT of the rendered text because upstream also draws
  // an icon glyph this port does not render (stripping the char alone
  // would delete information), cause C drops nothing -- upstream's
  // rewritten text IS the whole visible label, so both measurement and
  // render use it unconditionally.
  const label = applyGuillemet(raw);

  // G2 item 43: a `\n`/`\l`/`\r`-split label draws ONE `<text>` per line
  // in jar's real golden SVG (`Display.hasSeveralGuideLines`/`create0`'s
  // line-wrapping, `SvekEdge.java:299`) -- see `multiLineLabelAnchor`'s doc
  // comment for the jar-verified per-line layout formula. A label with no
  // line breaks keeps the EXACT pre-existing single-`<text>` path below,
  // unchanged (`EdgeGeo.label`, N62).
  // Escapes decode PER LINE, after the split -- decoding the whole string
  // first would let a decoded `<U+000A>` (a real newline) escape this
  // split, mirroring `StripeSimple.ts#decodeAtomEscapes`'s own established
  // per-line ordering.
  const { lines: splitLines, align } = splitDisplayLines(label);
  // cdd-T6 (A2a/M2): strip the leading visibility character from the drawn
  // FIRST line (`Display.java:415-416`) and record the icon block's own
  // anchor, exactly as `core/edge-label-box.ts#applyVisibilityIcon` already
  // reserved its `size+2` x `size+3` inside the DOT label box -- the
  // reservation is unchanged, so this moves ink only. See
  // `class-edge-visibility.ts` for the merge arithmetic and its jar
  // verification.
  const vis = stripEdgeLabelVisibility(splitLines[0] ?? '', classAttributeIconSize);
  const lines = [vis.text, ...splitLines.slice(1)].map(resolveTextEscapes);
  return { splitLines, align, vis, lines };
}
