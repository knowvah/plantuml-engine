/**
 * class-body-enhanced-layout.ts — assembles a classifier's `EnhancedBodyBlock`
 * list (`class-body-enhanced.ts#splitEnhancedBlocks`) into absolute, LOCAL-
 * to-body draw geometry: `ClassifierGeo['rows']`-shaped text rows (reusing
 * the SAME `renderer-classifier-box.ts#renderRowText` render path every
 * OTHER member row uses) plus new divider/tree-connector primitives.
 *
 * G2 N42 (mission priority 1). Every offset formula below is jar-verified
 * byte-exact against `fecolo-08-gepu579` (labeled separator + 1 leading
 * field + tree), `jajebo-21-dada557` (tree only, no separator), and
 * `pacagu-24-nune023` (labeled separator + EMPTY leading content + tree) —
 * see `plans/g2-class-svg/ledger.md` N42 for the full byte-level derivation
 * (`decorate()`/`TextBlockLineBefore`/`UHorizontalLine` arithmetic).
 *
 * CDD T27FU: {@link buildRowsBlockRows} additionally ports `MethodsOrFields
 * Area`'s embedded-`{{ }}`-diagram separation/stacking (java:109-123,
 * 141-152,429-440 — {@link extractEmbeds}/{@link stackEmbeds}'s own doc
 * comments). CDD B7FU-R2 item (a): also builds each block's port-election
 * input, see `class-body-enhanced-ports.ts`'s own doc comment.
 *
 * @see ~/git/plantuml/.../cucadiagram/BodyEnhancedAbstract.java#decorate
 * @see ~/git/plantuml/.../klimt/shape/TextBlockLineBefore.java
 * @see ~/git/plantuml/.../klimt/shape/UHorizontalLine.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/cucadiagram/MethodsOrFieldsArea.java:109-123,141-152,429-440
 */
import type { StringMeasurer } from '../../core/measurer.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';
import type { ClassifierGeo } from './layout.js';
import type { Member } from './ast.js';
import { parseMemberLine } from './class-member-parser.js';
import { buildMemberRow, type MemberRowBuild } from './class-member-creole.js';
import { formatMemberText } from './class-layout-helpers.js';
import {
  annotateWrappedMembers,
  buildSectionRows,
  buildWrappedSectionRowBuilds,
  sectionWidth,
  SECTION_MARGIN_TOP,
} from './class-member-rows.js';
import { splitEnhancedBlocks, type BlockSeparatorSpec } from './class-body-enhanced.js';
import type { TreeConnector } from './class-body-tree.js';
import {
  ClassifierBodyGeometry,
  ELEMENT_DEFAULT_LINE_THICKNESS,
  BODY_ENHANCED_MARGIN_X,
} from './class-body-enhanced-geometry.js';
import type { EmbeddedRenderer } from './class-nested-diagram-renderer.js';
import { layoutTableBlock, layoutTreeBlock } from './class-body-enhanced-special-blocks.js';
import type { NoteTableDraw } from './note-layout-measure-table.js';
import { extractEmbeds, stackEmbeds, type EmbeddedBlockGeo } from './class-body-enhanced-embeds.js';
import { buildPortMembers, translatePortMembers, type EnhancedPortMemberInput } from './class-body-enhanced-ports.js';

export type { EmbeddedBlockGeo } from './class-body-enhanced-embeds.js';

const ROW_ICON_ZONE_WIDTH = 14;
/** `AtomWithMargin(tree, 2, 2)` — vertical-only top/bottom margin wrapping
 *  the WHOLE tree block (distinct from `AtomTree`'s own internal
 *  `CELL_TEXT_MARGIN`, see `class-body-tree.ts`'s module doc comment). */
/** ADR-7: the ONE `src/core/` owner this file's plain/titled divider
 *  branches consume for their Y-axis geometry — see `class-body-enhanced-
 *  geometry.ts`'s own module doc comment. A single shared instance is
 *  safe: both constructor args are fixed constants for this diagram
 *  family, and `deriveHeightOffsets` carries no mutable state across calls. */
const CLASS_BODY_GEOMETRY = new ClassifierBodyGeometry(ELEMENT_DEFAULT_LINE_THICKNESS, BODY_ENHANCED_MARGIN_X);

/** Shared, per-classifier layout inputs -- bundled to stay inside this
 *  project's per-function param-count cap (mirrors `class-member-rows.ts
 *  #SectionRowContext`'s identical rationale). */
export interface EnhancedLayoutCtx {
  readonly fontSpec: { readonly family: string; readonly size: number };
  readonly measurer: StringMeasurer;
  readonly sprites: SpriteRegistry | undefined;
  readonly baselineOffset: number;
  /** odd T2d: {@link memberIconBlockHeight} of this classifier's `classAttributeIconSize`. */
  readonly iconBlockHeight: number;
  /** The classifier's own `headerRowHeight` -- every emitted `row.y`/
   *  `part.y`/`title.y` below is relative to `geo.y` DIRECTLY (matching
   *  every other `ClassifierGeo.rows[].y` consumer's convention), so this
   *  offset is added to the internal 0-based `cursor` at the point each
   *  coordinate is EMITTED (not to the returned `EnhancedBodyGeo.height`,
   *  which stays body-only -- `class-layout-helpers.ts`'s own `height:
   *  headerRowHeight + enhancedBody.height` sum would otherwise double
   *  count it). */
  readonly bodyTop: number;
  /** DI override for `class-nested-diagram-renderer.ts#
   *  getClassNestedDiagramRenderer`'s module-level singleton -- an explicit
   *  value here always wins (tests use this to avoid touching global
   *  state); production leaves it unset and falls back to the renderer
   *  `src/index.ts` registers once, where the class plugin is wired. */
  readonly nestedRenderer?: EmbeddedRenderer;
  /** `style.wrapWidth()` of the members (`MethodsOrFieldsArea.java:255,264`); absent or 0 for none. */
  readonly maxWidth?: number;
}

/** One rendered divider primitive — a plain horizontal line, optionally
 *  carrying a centered title label that splits the line in two (`class-
 *  body-enhanced.ts#BlockSeparatorSpec`'s own doc comment for `char`'s
 *  render-time meaning, resolved by `separatorStrokeWidth` below). */
export interface EnhancedDividerPart {
  readonly kind: 'divider';
  readonly y: number;
  /** `undefined` = the `'_'` sentinel's class-style LineThickness, resolved
   *  at render (C-6, `renderer-classifier-colors.ts#classStyleLineThickness`). */
  readonly strokeWidth: number | undefined;
  /** G2 N44: `UHorizontalLine#getStroke`'s `'.'` case (`new UStroke(1, 2,
   *  1)` -- dashVisible=1, dashSpace=2) -- jar-verified `gojofu-46-xaci340`/
   *  `paroxa-83-lofa387`'s `..` separators (`<line ... stroke-width:1;
   *  stroke-dasharray:1,2;>`). Absent for every other separator char
   *  (`-`/`=`/the synthetic leading `_`), matching upstream's `else` branch
   *  (no dash array emitted at all). */
  readonly strokeDasharray?: string;
  /** G3/O4: `UHorizontalLine#drawHLine`'s `style == '='` branch -- draws
   *  EVERY line segment (the whole span, or each half either side of a
   *  title) TWICE: once at `y`, once at `y+2` (`linazi-45-gevo553`'s
   *  `Foo1` object, `== ` separator between "and group" and "things
   *  together." -- jar's own `<line y=132>`/`<line y=134>` pair, SAME
   *  x1/x2 span). Absent (single line) for every other separator char. */
  readonly doubleLine?: boolean;
  readonly title?: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly text: string;
    readonly atoms: MemberRowBuild['atoms'];
    /** The font the atoms were measured at: an atom that is not text sits a descent of it below the baseline. */
    readonly fontSize: number;
  };
}

export interface EnhancedRowsPart {
  readonly kind: 'rows';
  readonly rows: ClassifierGeo['rows'];
  /** Absent/empty for every rows-block with no `{{ }}` content (zero
   *  behavior change) -- see {@link EmbeddedBlockGeo}'s own doc comment. */
  readonly embeds?: readonly EmbeddedBlockGeo[];
  /** CDD B7FU-R2 item (a): this block's own member rows, in the SAME
   *  election-ready shape `class-port-rows.ts`'s classic-path producer
   *  supplies -- see `class-body-enhanced-ports.ts#EnhancedPortMemberInput`'s
   *  own doc comment. Absent/empty for a block with no surviving member
   *  lines (an embed-only or blank block), mirroring `embeds`' convention. */
  readonly portMembers?: readonly EnhancedPortMemberInput[];
}

export interface EnhancedTreePart {
  readonly kind: 'tree';
  readonly rows: ClassifierGeo['rows'];
  readonly connectors: readonly TreeConnector[];
}

/** A creole table's block (`BodyEnhanced1.java:143-146`): `y` is the block's top, `x` its left margin. */
export interface EnhancedTablePart {
  readonly kind: 'table';
  readonly x: number;
  readonly y: number;
  readonly baselineOffset: number;
  readonly table: NoteTableDraw;
}

export type EnhancedBodyPart = EnhancedDividerPart | EnhancedRowsPart | EnhancedTreePart | EnhancedTablePart;

export interface EnhancedBodyGeo {
  readonly parts: readonly EnhancedBodyPart[];
  /** Member-area width contribution (caller takes `Math.max(headerWidth,
   *  this)`, mirroring the classic path's `memberAreaWidth`). */
  readonly width: number;
  /** Total body height, local to the body's own top (caller adds
   *  `headerRowHeight`, mirroring the classic path's `height` sum). */
  readonly height: number;
  /** CDD B7FU-R2 item (a): every rows-kind part's `portMembers`, flattened
   *  (tree parts contribute none -- see `class-body-enhanced-ports.ts`). */
  readonly portMembers: readonly EnhancedPortMemberInput[];
}

/** `UHorizontalLine#getStroke`: `'-'`/`'='` -> `UStroke.simple()` (thickness
 *  1); `'.'` -> `new UStroke(1, 2, 1)` (thickness 1, dashed -- G2 N44, see
 *  {@link EnhancedDividerPart.strokeDasharray}'s own doc comment); anything
 *  else (`'_'`, the synthetic block0/trailing-empty sentinel) falls to
 *  `UStroke.withThickness(defaultThickness)` -- the class style's
 *  LineThickness, returned `undefined` here and resolved at render (C-6). `'='`'s OWN double-hline rendering (`UHorizontalLine
 *  #drawHLine`'s `if (style == '=') drawSimpleHline(..., y + 2)`) remains
 *  zero corpus reach in this iteration's newly-reached fixtures -- named,
 *  NOT ported (unchanged from N42's original scoping). */
function separatorStrokeWidth(char: string): number | undefined {
  return char === '-' || char === '=' || char === '.' ? 1 : undefined;
}

function separatorStrokeDasharray(char: string): string | undefined {
  return char === '.' ? '1,2' : undefined;
}

/** `UHorizontalLine#isDouble` -- G3/O4, see `EnhancedDividerPart
 *  .doubleLine`'s own doc comment. */
function separatorIsDouble(char: string): boolean {
  return char === '=';
}

/** Shift a block's rows from the origin to their final `contentTop`. Row `y`
 *  is the only absolute field a build carries, so a translate is equivalent to
 *  rebuilding at that top -- and cheaper. */
function translateRows(rows: ClassifierGeo['rows'], contentTop: number): ClassifierGeo['rows'] {
  return contentTop === 0 ? rows : rows.map((r) => ({ ...r, y: r.y + contentTop }));
}

/** Same shift as {@link translateRows}, for a rows-block's own embeds
 *  (built at the origin by the `layoutPlainDividerRows`/`layoutTitledDividerRows`
 *  probe, same reason). */
function translateEmbeds(embeds: readonly EmbeddedBlockGeo[], contentTop: number): readonly EmbeddedBlockGeo[] {
  return contentTop === 0 ? embeds : embeds.map((e) => ({ ...e, y: e.y + contentTop }));
}

/** `embeds`/`portMembers` omitted entirely when empty (zero behavior
 *  change for every rows-block with no `{{ }}` content / no surviving
 *  member lines) -- shared by all three `layout*Rows` branches below. */
function rowsPart(
  rows: ClassifierGeo['rows'],
  embeds: readonly EmbeddedBlockGeo[],
  portMembers: readonly EnhancedPortMemberInput[],
): EnhancedRowsPart {
  return {
    kind: 'rows',
    rows,
    ...(embeds.length > 0 ? { embeds } : {}),
    ...(portMembers.length > 0 ? { portMembers } : {}),
  };
}

interface RowsBlockResult {
  readonly rows: ClassifierGeo['rows'];
  readonly width: number;
  readonly contentHeight: number;
  readonly embeds: readonly EmbeddedBlockGeo[];
  readonly portMembers: readonly EnhancedPortMemberInput[];
}

/** Builds one rows-block's member rows (icon-column reservation scanned
 *  over the WHOLE block, mirroring `class-member-rows.ts#sectionWidth`'s
 *  established per-section — here per-block — gating) at a given LOCAL
 *  `contentTop`. CDD T27FU: `{{ }}` blocks are separated out FIRST (see
 *  {@link extractEmbeds}) and stacked below the surviving member rows (see
 *  {@link stackEmbeds}), mirroring `MethodsOrFieldsArea`'s own constructor
 *  + dimension/draw split. */
function buildRowsBlockRows(lines: readonly string[], ctx: EnhancedLayoutCtx, contentTop: number): RowsBlockResult {
  const { memberLines, embedSources } = extractEmbeds(lines);
  const { flat, hasIcon } = blockRowBuilds(memberLines, ctx);
  const rows = placeBlockRows(flat, hasIcon, ctx, contentTop);
  const membersHeight = flat.builds.reduce((sum, b) => sum + b.height, 0);
  const embeds = stackEmbeds(embedSources, ctx, contentTop + membersHeight);
  return {
    rows,
    width: Math.max(sectionWidth(flat.builds, hasIcon), embedsWidth(embeds)),
    contentHeight: membersHeight + embeds.reduce((sum, e) => sum + e.height, 0),
    embeds,
    portMembers: buildPortMembers(flat, contentTop),
  };
}

/** A rows-block's member lines parsed, formatted and wrapped, and whether
 *  the block reserves the visibility-icon column. */
function blockRowBuilds(
  memberLines: readonly string[],
  ctx: EnhancedLayoutCtx,
): { flat: ReturnType<typeof buildWrappedSectionRowBuilds>; hasIcon: boolean } {
  // A2s R2d (pejone-71-tige404/xonamo-50-podo529): a null parse is a blank
  // (or blank-equivalent) line, and upstream's enhanced path KEEPS it as one
  // empty row -- `rawBodyWithoutHidden()` wraps every raw line in a Member
  // (BodierLikeClassOrObject.java:191-205), `BodyEnhanced1#getArea` adds
  // each non-separator line to its block's display (BodyEnhanced1.java:
  // 159-166), and `MethodsOrFieldsArea#calculateDimensionOnlyMembers` sums
  // one row height per display line (MethodsOrFieldsArea.java:161-166). The
  // classic-body empties filtering (getFieldsToDisplay/getMethodsToDisplay,
  // java:114-172) never runs on this path. jar-verified: one 14px row per
  // blank, zero width contribution (scratch R2d probes p1/p3).
  const members = memberLines.map(
    (line): Member => parseMemberLine(line) ?? { visibility: '+', name: '', isStatic: false, isAbstract: false },
  );
  // NOT point-free: `formatMemberText` has an optional 2nd param (A13
  // `keepVisibilityChar`) that `.map`'s index argument would silently fill.
  const texts = members.map((m) => formatMemberText(m));
  return {
    flat: buildWrappedSectionRowBuilds(members, texts, ctx.fontSpec, ctx.measurer, ctx.maxWidth ?? 0, ctx.sprites),
    hasIcon: members.some((m) => m.visibilityExplicit === true),
  };
}

/** One `MethodsOrFieldsArea` per block draws and measures the members, as
 *  the classic sections' does. */
function placeBlockRows(
  flat: ReturnType<typeof buildWrappedSectionRowBuilds>,
  hasIcon: boolean,
  ctx: EnhancedLayoutCtx,
  contentTop: number,
): ClassifierGeo['rows'] {
  const rowCtx = {
    baselineOffset: ctx.baselineOffset,
    iconZoneWidth: ROW_ICON_ZONE_WIDTH,
    iconBlockHeight: ctx.iconBlockHeight,
    fontSize: ctx.fontSpec.size,
  };
  const placed = buildSectionRows(
    flat.members,
    flat.texts,
    flat.builds,
    contentTop - SECTION_MARGIN_TOP,
    hasIcon,
    rowCtx,
  );
  return annotateWrappedMembers(placed, flat);
}

/** Box geometry uses each embed's size -- the SAME `UImageSvg` size that is
 *  drawn (`class-body-enhanced-embeds.ts#renderEmbed`). Width margin
 *  mirrors `TextBlockUtils.withMargin(this, 6, 4)` (`MethodsOrFieldsArea
 *  .java:87`) -- margin distributes over `Math.max` identically to
 *  `sectionWidth`'s own `+ NAME_MARGIN_TOTAL * 2`, so adding it here is
 *  equivalent to wrapping the combined area once (`BODY_ENHANCED_MARGIN_X`
 *  = `BodyEnhanced1.getMarginX()`); zero when the block has no embed. */
function embedsWidth(embeds: readonly EmbeddedBlockGeo[]): number {
  if (embeds.length === 0) return 0;
  return embeds.reduce((max, e) => Math.max(max, e.width), 0) + BODY_ENHANCED_MARGIN_X * 2;
}

/**
 * `TextBlockLineBefore#calculateDimension`'s `dim.atLeast(dimTitle.width +
 * 8, ...)` floor — a titled separator's OWN label can widen the block past
 * its member content. Unverified against a jar sample where this floor
 * actually binds; implemented
 * per the literal upstream formula rather than left out, since it is
 * directly part of the ported `decorate()` algorithm, not a speculative
 * extension.
 */
function rowsBlockWidth(memberAreaWidth: number, titleWidth: number | undefined): number {
  return titleWidth === undefined ? memberAreaWidth : Math.max(memberAreaWidth, titleWidth + 8);
}

export interface BlockLayoutResult {
  readonly cursor: number;
  readonly width: number;
}

/** `decorate()`'s `separator === 0` branch: `withMargin(block, marginX, 0)`
 *  -- zero vertical margin, no divider drawn. */
function layoutUndividedRows(
  lines: readonly string[],
  ctx: EnhancedLayoutCtx,
  cursor: number,
  parts: EnhancedBodyPart[],
): BlockLayoutResult {
  const { rows, width, contentHeight, embeds, portMembers } = buildRowsBlockRows(lines, ctx, cursor);
  parts.push(rowsPart(rows, embeds, portMembers));
  return { cursor: cursor + contentHeight, width };
}

/** The separator line a block draws at `y`, in its character's stroke. */
function dividerPart(y: number, char: string): Extract<EnhancedBodyPart, { kind: 'divider' }> {
  const strokeDasharray = separatorStrokeDasharray(char);
  return {
    kind: 'divider',
    y,
    strokeWidth: separatorStrokeWidth(char),
    ...(strokeDasharray !== undefined ? { strokeDasharray } : {}),
    ...(separatorIsDouble(char) ? { doubleLine: true as const } : {}),
  };
}

/** `decorate()`'s no-title branch — divider/content Y offsets and the
 *  advanced cursor come from `CLASS_BODY_GEOMETRY` (ADR-7: the ONE
 *  `src/core/` owner of this arithmetic; see `class-body-enhanced-
 *  geometry.ts`'s own module doc comment), not a local re-derivation. */
function layoutPlainDividerRows(
  lines: readonly string[],
  char: string,
  ctx: EnhancedLayoutCtx,
  cursor: number,
): { rows: EnhancedBodyPart[]; result: BlockLayoutResult } {
  // A2s R2d: every line in a rows-block is one row (blanks included), so
  // row count is simply `lines.length`. A2s (rotisi-30-loge424): content
  // height is the SUM OF ITS ROWS' OWN heights, not `lines.length *
  // fontSize` (`MethodsOrFieldsArea#calculateDimensionOnlyMembers`, java:
  // 161-166). Built at the origin first because `deriveHeightOffsets`
  // needs the height to place `contentTop`; rows/embeds/portMembers are
  // then translated rather than rebuilt.
  const probe = buildRowsBlockRows(lines, ctx, 0);
  const offsets = CLASS_BODY_GEOMETRY.deriveHeightOffsets(probe.contentHeight, char);
  const dividerY = cursor + offsets.dividerY;
  const contentTop = cursor + offsets.contentTop;
  const rows = translateRows(probe.rows, contentTop);
  const embeds = translateEmbeds(probe.embeds, contentTop);
  const portMembers = translatePortMembers(probe.portMembers, contentTop);
  const width = probe.width;
  const partsOut: EnhancedBodyPart[] = [dividerPart(dividerY, char), rowsPart(rows, embeds, portMembers)];
  return {
    rows: partsOut,
    result: { cursor: cursor + offsets.totalHeight, width: rowsBlockWidth(width, undefined) },
  };
}

/** `decorate()`'s title branch: content draws FIRST (at local top =
 *  `dimTitleHeight`, both the outer AND inner top margins stacking to
 *  exactly one title-height), THEN the divider+label AFTER (jar-verified
 *  DOM order — see this file's own module doc comment). Y offsets and the
 *  advanced cursor come from `CLASS_BODY_GEOMETRY` (ADR-7), not a local
 *  re-derivation — only the title's own baseline (`UHorizontalLine
 *  #drawTitleInternal`'s formula, a DIFFERENT, already-ported class outside
 *  this task's write-set) is applied analytically, per `class-body-
 *  enhanced-geometry.ts#ClassifierBodyGeometry`'s own doc comment. */
function layoutTitledDividerRows(
  lines: readonly string[],
  separator: BlockSeparatorSpec,
  ctx: EnhancedLayoutCtx,
  cursor: number,
): { rows: EnhancedBodyPart[]; result: BlockLayoutResult } {
  const { fontSpec, measurer, sprites, baselineOffset } = ctx;
  const titleBuild = buildMemberRow(separator.title!, {}, fontSpec, measurer, sprites);
  const dimTitleHeight = fontSpec.size; // a title is always a single creole line
  // Row-height sum, not `lines.length * fontSize` -- see layoutPlainDividerRows.
  const probe = buildRowsBlockRows(lines, ctx, 0);
  const offsets = CLASS_BODY_GEOMETRY.deriveHeightOffsets(probe.contentHeight, separator.char, dimTitleHeight);
  const contentTop = cursor + offsets.contentTop;
  const rows = translateRows(probe.rows, contentTop);
  const embeds = translateEmbeds(probe.embeds, contentTop);
  const portMembers = translatePortMembers(probe.portMembers, contentTop);
  const width = probe.width;
  const dividerY = cursor + offsets.dividerY;
  const titleBaselineY = dividerY - dimTitleHeight / 2 - 0.5 + baselineOffset;
  const { width: titleWidth, atoms } = titleBuild;
  const title = { x: 0, y: titleBaselineY, width: titleWidth, text: separator.title!, atoms, fontSize: fontSpec.size };
  const partsOut: EnhancedBodyPart[] = [
    rowsPart(rows, embeds, portMembers),
    { ...dividerPart(dividerY, separator.char), title },
  ];
  return {
    rows: partsOut,
    result: { cursor: cursor + offsets.totalHeight, width: rowsBlockWidth(width, titleWidth) },
  };
}

/** One rows-block (`EnhancedBodyBlock` with `kind: 'rows'`) — dispatches to
 *  one of `decorate()`'s three branches (undivided / plain divider /
 *  titled divider), pushing its part(s) and returning the advanced
 *  cursor. Height formulas are jar-verified byte-exact — see this file's
 *  own module doc comment. */
function layoutRowsBlock(
  lines: readonly string[],
  separator: BlockSeparatorSpec | undefined,
  ctx: EnhancedLayoutCtx,
  cursor: number,
  parts: EnhancedBodyPart[],
): BlockLayoutResult {
  if (separator === undefined) return layoutUndividedRows(lines, ctx, cursor, parts);
  if (separator.title === undefined) {
    const { rows, result } = layoutPlainDividerRows(lines, separator.char, ctx, cursor);
    parts.push(...rows);
    return result;
  }
  const { rows, result } = layoutTitledDividerRows(lines, separator, ctx, cursor);
  parts.push(...rows);
  return result;
}

/**
 * Assembles the full enhanced-body geometry for a classifier's raw member
 * lines. Mirrors `measureGenericClassifier`'s classic-path signature
 * closely enough that `class-layout-helpers.ts` can branch cleanly between
 * the two.
 */
export function measureEnhancedBody(rawLines: readonly string[], ctx: EnhancedLayoutCtx): EnhancedBodyGeo {
  const blocks = splitEnhancedBlocks(rawLines);
  const parts: EnhancedBodyPart[] = [];
  // `cursor` starts at `ctx.bodyTop` (`headerRowHeight`) so every emitted
  // row/divider/title y IS `geo.y`-relative directly -- see `EnhancedLayoutCtx
  // .bodyTop`'s own doc comment for why the returned `height` below
  // subtracts it back out.
  let cursor = ctx.bodyTop;
  let width = 0;
  for (const block of blocks) {
    const result =
      block.kind === 'tree'
        ? layoutTreeBlock(block, ctx, cursor, parts)
        : block.kind === 'table'
          ? layoutTableBlock(block, ctx, cursor, parts)
          : layoutRowsBlock(block.lines, block.separator, ctx, cursor, parts);
    cursor = result.cursor;
    width = Math.max(width, result.width);
  }
  const portMembers = parts.filter((p): p is EnhancedRowsPart => p.kind === 'rows').flatMap((p) => p.portMembers ?? []);
  return { parts, width, height: cursor - ctx.bodyTop, portMembers };
}
