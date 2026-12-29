/**
 * `folder` / `package` leaf sizing — `USymbolFolder(sname, showTitle)`.
 *
 * Split out of `leaf-sizing.ts` to keep that file under the project's
 * 500-line cap (S1L-f part 2b). Self-contained: one exported entry point
 * (`measureFolderLeaf`) plus the three `mergeTB` block helpers it composes.
 *
 * {@link folderTextBlock}'s embed branch: a `{{ ... }}` label routes
 * through the real `EmbeddedDiagram` machinery instead of being measured
 * as literal text lines (`rojida-14-fuli428` mechanism 2).
 */

import type { FontConfiguration } from '../../klimt/shape/UText.js';
import { sizingAtomImageResolverFor } from './leaf-sizing-entity.js';
import { buildTextBlock } from './EntityImageDescriptionTextBlock.js';
import { packageTitle } from './EntityImageDescriptionName.js';
import type { LeafSizingSubject } from './LeafSizingSubject.js';
import type { StringMeasurer, FontSpec } from '../../measurer.js';
import type { SpriteDimsLookup } from '../../creole-atoms.js';
import { textBlockHeight, maxLineWidth, atomHeightBonus } from './leaf-sizing-text.js';
import { measureShownFolderTitle, type ShownFolderTitleOpts } from './leaf-sizing-folder-title.js';
import {
  type BoxSizingOpts,
  BOX_MIN_WIDTH_DEFAULT,
  DEFAULT_BOX_MARGIN,
  FOLDER_FAMILY_SHOW_TITLE,
  FOLDER_TAB_HEIGHT,
  FOLDER_TAB_WIDTH,
  LINE_HEIGHT_FACTOR,
  STEREO_MARGIN,
  SYMBOL_BOX_MARGIN,
  type Dim,
} from './leaf-sizing-consts.js';
import { EmbeddedDiagram, getEmbeddedType } from '../../EmbeddedDiagram.js';
import { descEmbeddedRenderer } from './EntityImageDescriptionEmbed.js';
import { MeasurerStringBounder } from '../../measurer-bounder.js';
import { HorizontalAlignment } from '../../klimt/geom/HorizontalAlignment.js';

/**
 * `folder` / `package` leaf — `USymbolFolder(sname, showTitle)`, the one
 * symbol class behind both (USymbols.java:79/86). Its `asSmall`
 * `calculateDimension` is
 *
 *   getMargin().addDimension(dimName.mergeTB(dimStereo, dimLabel))
 *
 * with `getMargin() = Margin(10, 10+10, 10+3, 10)` -> `[30 h, 23 v]` and
 * `dimName = showTitle ? title.calculateDimension() : XDimension2D(40, 15)`
 * (USymbolFolder.java:146/172/177-183). `mergeTB` stacks: width is the MAX of
 * the three blocks, height their SUM. That single formula explains both
 * forms, which is why they share this function:
 *
 * - `folder` (showTitle=false): the tab is the FIXED (40, 15) block, so 40
 *   FLOORS the content width and 15 adds to the height, while the element's
 *   text rides in the LABEL slot. The floor is the part this port was
 *   missing (`folder b` measured 37.79 vs the jar's 70.00 = max(40, 7.79) +
 *   30); it only ever bites on a short name, which is why no corpus fixture
 *   caught it until now.
 * - `package` (showTitle=true): `dimName` is the real title block, and the
 *   title is the element's DISPLAY (its code where the display is white),
 *   the LABEL empty (upstream #2994). `package "a b c d e f g"` is 91.787 =
 *   49.7875 + 12 + 30 at height 37 = 14 + 23.
 *
 * SI1 T12 (ADR-4): the shown title block is now the FAITHFUL
 * `BodyFactory.create2` → `BodyEnhanced1` route
 * (`leaf-sizing-folder-title.ts`) — the `+ 12` in the verified numbers
 * above is `BodyEnhanced1`'s `getMarginX()=6` both sides
 * (BodyEnhancedAbstract.java:107-109), no longer the measured-but-untraced
 * `FOLDER_SHOWN_TITLE_EXTRA_WIDTH` flat constant (deleted).
 */
/** The three `mergeTB` block dims (`dimName`/`dimLabel`/`dimStereo`)
 *  {@link measureFolderLeaf} composes into a `Dim` and {@link
 *  measureFolderLeafInk} feeds to the REAL `USymbolFolder.ts#asSmall` as
 *  {@link declaredSizeBlock} stand-ins -- split out so both derive the
 *  SAME numbers from ONE formula (T2b, D5: sizing and ink must agree on
 *  what box `asSmall` was given). showTitle puts the display in the title
 *  slot and leaves the label empty; !showTitle
 *  leaves the title fixed (40, 15) and the display is the whole label. The
 *  shown title is the faithful `BodyFactory.create2`→`BodyEnhanced1` block
 *  (SI1 T12/ADR-4 — see `leaf-sizing-folder-title.ts`; upstream
 *  `getDimTitle` never measures `title` when `showTitle` is false,
 *  USymbolFolder.java:172). */
function folderBlockDims(
  node: LeafSizingSubject,
  fontSpec: FontSpec,
  measurer: StringMeasurer,
  opts: BoxSizingOpts | undefined,
  sprites: SpriteDimsLookup | undefined,
): {
  showTitle: boolean;
  title: readonly [number, number];
  label: readonly [number, number];
  stereo: readonly [number, number];
} {
  const symbol = node.symbol;
  const lineH = fontSpec.size * LINE_HEIGHT_FACTOR;
  const showTitle = FOLDER_FAMILY_SHOW_TITLE[symbol] === true;
  const shown = packageTitle(node.id, node.display);
  const title = showTitle
    ? measureShownFolderTitle(shown, fontSpec, measurer, shownTitleOpts(node, opts), sprites)
    : ([FOLDER_TAB_WIDTH, FOLDER_TAB_HEIGHT] as const);
  // A package's `desc` is empty: its tab carries the display (`EntityImageDescription.java:183-184`).
  const labelText = showTitle ? '' : node.display;
  // `desc` wraps at the body style's `style.wrapWidth()` (`EntityImageDescription.java:184-188`), read off the entity's
  // styles first, as the renderer and `leaf-sizing-entity.ts#sizedFromStyle` do.
  const wrapWidth = node.entitySizing?.wrapWidth ?? opts?.wrapWidth ?? 0;
  const label = folderTextBlock(labelText, fontSpec, measurer, sprites, wrapWidth);
  const stereo = folderStereoBlock(node, fontSpec, measurer, lineH);
  return { showTitle, title, label, stereo };
}

/** The title's floor is `styleTitle`'s `MinimumWidth`; its wrap is `styleTitle.wrapWidth()` (`MethodsOrFieldsArea
 *  .java:255`, `:264`), read off the entity's styles where a builder answered, else `skinparam wrapWidth` (which
 *  upstream converts onto `element`, `FromSkinparamToStyle.java:260`, so it reaches `styleTitle` too). */
function shownTitleOpts(node: LeafSizingSubject, opts: BoxSizingOpts | undefined): ShownFolderTitleOpts {
  return {
    guillemet: opts?.guillemet,
    wrapWidth: node.entitySizing?.wrapWidthTitle ?? opts?.wrapWidth,
    // `styleTitle.value(PName.MinimumWidth)` (`BodyEnhanced1.java:182-184`), as `buildEntityName` draws it.
    minimumWidth: node.entitySizing?.minimumWidthTitle,
  };
}

export function measureFolderLeaf(
  node: LeafSizingSubject,
  fontSpec: FontSpec,
  measurer: StringMeasurer,
  opts: BoxSizingOpts | undefined,
  sprites: SpriteDimsLookup | undefined,
): Dim {
  const [marginH, marginV] = SYMBOL_BOX_MARGIN[node.symbol] ?? DEFAULT_BOX_MARGIN;
  const { title, label, stereo } = folderBlockDims(node, fontSpec, measurer, opts, sprites);
  const [titleW, titleH] = title;
  const [labelW, labelH] = label;
  const [stereoW, stereoH] = stereo;

  // `MinimumWidth` floors the CONTENT width before margin, exactly as in
  // `measureBox` — S1L-g wired `skinparam minClassWidth` / scoped `<style>
  // <sname> { MinimumWidth }` through `LeafSizingCtx#minimumWidthFor`, and
  // `package` is one of its consumers (zotiru-33-legi180).
  const minContentW = opts?.minimumWidth ?? BOX_MIN_WIDTH_DEFAULT;
  return {
    width: Math.max(minContentW, titleW, labelW, stereoW) + marginH,
    height: titleH + labelH + stereoH + marginV,
  };
}

/**
 * `dimLabel` — an EMPTY label contributes a zero block, not a blank line
 * (`''.split('\n')` would otherwise bill it one `lineH`).
 *
 * T2b (rojida-14-fuli428 mechanism 2): a label whose FIRST line opens a
 * `{{ ... }}` embedded diagram is the SAME `desc` content
 * `EntityImageDescriptionDelegates.ts#buildDesc` routes through the real
 * `EmbeddedDiagram` machinery -- measuring it as literal text lines here
 * (the pre-existing fallthrough below) gave the 3-line embed's `{{`/
 * content/`}}` lines a `3 * lineH = 42`-tall block that matches the jar's
 * `EmbeddedDiagram.java:148-152` `(42, 42)` catch fallback only by
 * COINCIDENCE (a 4-line embed measured 56, not 42 -- the jar-verified
 * regression `decisions.md` D5 names). Routing through the real
 * `EmbeddedDiagram.calculateDimension` (via {@link descEmbeddedRenderer},
 * this port's `NestedDiagramRenderer`) takes the SVG arm
 * (`EmbeddedDiagram.java:129-133`): the slot is the nested document's own
 * `UImageSvg` width/height, as the jar reports it once the oracle's
 * bounder says `matchesProperty("SVG")`.
 */
function folderTextBlock(
  text: string,
  fontSpec: FontSpec,
  measurer: StringMeasurer,
  sprites: SpriteDimsLookup | undefined,
  wrapWidth: number,
): readonly [number, number] {
  if (text === '') return [0, 0];
  const embedded = embeddedLabelDimension(text, measurer);
  if (embedded !== undefined) return embedded;
  if (wrapWidth > 0) {
    // `BodyFactory.create3(display, ..., style.wrapWidth(), style)` (`EntityImageDescription.java:188-191`): the block that
    // draws, which `wrapWidth` narrows.
    const font: FontConfiguration = { color: null, styles: new Set(), ...fontSpec };
    const block = buildTextBlock(
      text,
      font,
      HorizontalAlignment.LEFT,
      sizingAtomImageResolverFor(sprites)(font),
      wrapWidth,
    );
    const dim = block.calculateDimension(new MeasurerStringBounder(measurer));
    return [dim.getWidth(), dim.getHeight()];
  }
  const lineH = fontSpec.size * LINE_HEIGHT_FACTOR;
  return [
    maxLineWidth(text, fontSpec, measurer, sprites),
    // cdd6 T3f (cepedu-19-namu934): each line at its OWN tallest font --
    // a `=` heading is `fontConfiguration.bigger(4).bold()` (StripeSimple
    // .java:199-202), which the flat `lineH` never saw.
    textBlockHeight(text, lineH, fontSpec, measurer) + atomHeightBonus(text, fontSpec, sprites),
  ];
}

/**
 * `undefined` when the label's first line does not open a `{{ ... }}`
 * block (`getEmbeddedType`, the SAME dispatch `klimt/creole/legacy/
 * CreoleParser.ts#processDisplayLine` uses to decide the identical
 * question for a `desc` line) -- every non-embed label is unaffected.
 * `null` `skinParam` matches `buildLocalSkinSimple`'s own construction:
 * upstream's `Previous.createFrom(skinParam.values())` continuity has no
 * caller reachable from this sizing-only seam either.
 */
function embeddedLabelDimension(text: string, measurer: StringMeasurer): readonly [number, number] | undefined {
  const lines = text.split('\n');
  const type = getEmbeddedType(lines[0] ?? '');
  if (type === null) return undefined;
  const embedded = EmbeddedDiagram.createAndSkip(type, lines.slice(1)[Symbol.iterator](), null, descEmbeddedRenderer());
  const dim = embedded.calculateDimension(new MeasurerStringBounder(measurer));
  return [dim.getWidth(), dim.getHeight()];
}

/** `dimStereo` — the third mergeTB block: widest guillemet label, one line of
 *  height per tag (the same rule `measureBox` applies). */
function folderStereoBlock(
  node: LeafSizingSubject,
  fontSpec: FontSpec,
  measurer: StringMeasurer,
  lineH: number,
): readonly [number, number] {
  const tags = node.stereotype;
  if (tags === undefined || tags.length === 0) return [0, 0];
  const widest = Math.max(...tags.map((s) => measurer.measure(`«${s}»`, fontSpec).width));
  return [widest + STEREO_MARGIN, lineH * tags.length];
}
