/**
 * The usecase/actor USymbol box and the lollipop-interface circle+label —
 * the two classifier kinds whose svek box is NOT the generic name+members
 * rect (`class-layout-generic-classifier.ts#measureGenericClassifier`).
 *
 * Split out of class-layout-helpers.ts purely to keep every function under
 * the project's per-function complexity/size caps and the file under the
 * 500-line cap. No behavior differs from the original inline code — this
 * is a pure move.
 */

import type { Classifier } from './ast.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { measureLeafNode, type LeafSymbolInk } from '../../core/svek/image/leaf-sizing.js';
import type { MeasuredClassifier } from './class-layout-helpers.js';
import { LOLLIPOP_SIZE } from './class-lollipop.js';
import { drawLollipopDesc, lollipopDesc, lollipopFont } from './class-shape-leaf.js';
import { spriteDimsLookupFor, type SpriteRegistry } from '../../core/sprite-commands.js';
import type { Theme } from '../../core/theme.js';
import { resolveActorStyle, mapComponentStyle } from '../../core/decoration/symbol/usymbol-resolve.js';
import {
  sizingAtomImageResolverFor,
  measureEntityLeaf,
  measureEntityLeafInk,
} from '../../core/svek/image/leaf-sizing-entity.js';
import type { LeafSizingSubject } from '../../core/svek/image/LeafSizingSubject.js';
import { classUSymbolKeyword } from './class-description-style.js';
import {
  descriptionLooks,
  descriptionSizing,
  descriptionSizingOpts,
  type DescriptionLooks,
} from './class-description-looks.js';
import {
  leafStereotypeSizing,
  resolveStyleStereotypeTags,
  resolveVisibleStereotypeLabels,
} from './class-stereotype.js';
import {
  EntityImageDescription,
  type EntityImageDescriptionParams,
  type EntityImageDescriptionLinkInfo,
  type Margins,
} from '../../core/svek/image/EntityImageDescription.js';
import { LimitFinder } from '../../core/klimt/drawing/LimitFinder.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import type { SpriteDimsLookup } from '../../core/creole-atoms.js';

/**
 * cdd5-T4b: a `usecase/` leaf is `LeafType.USECASE_BUSINESS`, whose USymbol
 * is `USECASE_BUSINESS` (`abel/Entity.java:412-413`: "if (getLeafType() ==
 * LeafType.USECASE_BUSINESS) return USymbols.USECASE_BUSINESS;"), sized by
 * the same `EntityImageDescription` as a plain usecase
 * (`svek/GeneralImageBuilder.java:173-174`). cuts T3: every usecase/actor
 * is now the one `LeafSizingSubject` both `measureEntityLeaf` (the box, no
 * min-width floor) and `measureEntityLeafInk` (an actor's ink) read, with
 * the leaf's own `descriptionSizingOpts`.
 */
function usecaseOrActorSubject(classifier: Classifier, looks: DescriptionLooks): LeafSizingSubject {
  return {
    id: '',
    display: classifier.display,
    symbol: classUSymbolKeyword(classifier),
    // cuts T4 push-forward: plus the `stereo` block the draw adds (`EntityImageDescription.java:192-202`).
    ...leafStereotypeSizing(classifier),
    entitySizing: descriptionSizing(looks),
  };
}

/**
 * Measure the usecase/actor USymbol box — the two allowmixing kinds whose
 * svek box is NOT the generic name+members rect (see measureClassifier).
 *
 * SI10/ADR-2: routes through the description engine's `measureEntityLeaf`
 * (the SAME faithful `EntityImageDescription` path the description diagram
 * engine uses for these two USymbols) rather
 * than the class engine's own analytic substitute. This function still
 * builds its own `MeasuredClassifier` shape (`rows`/`dividerYs`) — that
 * composition is class-specific and unaffected by where `dim` comes from.
 *
 * `sprites` (SI10 scope item 3): threaded from
 * `class-layout-helpers.ts#tryMeasureNonGenericClassifier`, already in
 * scope there for the `measureObjectClassifier` call one line above this
 * branch's dispatch — previously NOT forwarded here, so a class-diagram
 * usecase/actor with a `<$sprite>` display measured with no sprite
 * awareness at all.
 */
export function measureUsecaseOrActor(
  classifier: Classifier,
  theme: Theme,
  measurer: StringMeasurer,
  sprites?: SpriteRegistry,
): MeasuredClassifier {
  const spriteDims = sprites !== undefined ? spriteDimsLookupFor(sprites) : undefined;
  const looks = descriptionLooks(classifier, resolveStyleStereotypeTags(classifier), theme);
  const subject = usecaseOrActorSubject(classifier, looks);
  const fontSpec = { family: looks.fcTitle.family, size: looks.fcTitle.size };
  const opts = descriptionSizingOpts(looks, subject.symbol, theme);
  const leafCtx = { opts, sprites: spriteDims, measurer };
  const dim = measureEntityLeaf(subject, fontSpec, leafCtx, false);
  // The DRAWN ink extent, carried through to `class-ink-box.ts
  // #addClassifierInk` so an actor's ink is its own head/body/label union
  // rather than `addRectInk`'s `(x - 1, y - 1)` box corner — which sits 1.5
  // above the drawn head ellipse's real top of `y + 0.5` and shifts the
  // whole document by that much (`cacoma-43-poxu615`,
  // `.agent-notes/class-ink-shared-offset-groups.md` item (b)).
  //
  // ACTOR ONLY, deliberately: a `usecase` leaf already dispatches to
  // `addEllipseInk`, a jar-verified rule this mission must leave
  // byte-identical (decision D2), so measuring ink no consumer reads would
  // be dead work. Routing usecase through the same walk is a separate,
  // measurable question — see this mission's journal.
  // cuts T3: the walk draws the SAME subject the box is sized from, so a wider `styleTitle` stroke reaches the ink.
  const symbolInk = classifier.kind !== 'usecase' ? measureEntityLeafInk(subject, fontSpec, leafCtx) : undefined;

  // SI14 T5: no longer pre-resolves the label's creole atoms here. That
  // existed only because `renderClass(geo, theme)` received no sprite
  // registry -- since SI14 T3/T4 it does (`ClassGeometry.measurer`/
  // `.sprites`), and `renderer-usymbol-entity.ts` draws this row through the
  // SAME `EntityImageDescription.drawU` faithful path the description engine
  // uses, which measures and draws atoms itself at draw time. This row now
  // only carries plain `text` -- the established `rows[].atoms` carrier
  // (`class-geo-types.ts` G2 N22) remains populated for member rows and
  // notes (`class-member-rows.ts`, `class-body-enhanced-layout.ts`,
  // `note-layout-measure.ts`), which this change does not touch.
  const row = {
    text: classifier.display,
    y: dim.height / 2,
    indent: 0,
    italic: false,
  };
  return {
    width: dim.width,
    height: dim.height,
    rows: [row],
    dividerYs: [],
    ...(symbolInk !== undefined ? { symbolInk } : {}),
  };
}

/** The ink of the label drawn under a lollipop, `desc.drawU(ug.apply(new UTranslate(x, y)))` in `LimitFinder`'s walk. */
function lollipopLabelInk(
  classifier: Classifier,
  theme: Theme,
  measurer: StringMeasurer,
  sprites: SpriteDimsLookup | undefined,
): LeafSymbolInk | undefined {
  const font = lollipopFont(classifier, theme, CIRCLE_SIZING_PLACEHOLDER_COLOR);
  const desc = lollipopDesc(classifier.display, font, theme, sizingAtomImageResolverFor(sprites)(font));
  const finder = LimitFinder.create(new MeasurerStringBounder(measurer), false);
  drawLollipopDesc(desc, finder);
  const minX = finder.getMinX();
  if (!Number.isFinite(minX) || minX > finder.getMaxX()) return undefined;
  return { minX, minY: finder.getMinY(), maxX: finder.getMaxX(), maxY: finder.getMaxY() };
}

/**
 * The interface lollipop: a fixed `(SIZE, SIZE)` node (`EntityImageLollipopInterface.java:89-91`), whose label is drawn
 * under the circle and reserves nothing. The label's own ink rides on `symbolInk`: it reaches past the circle on both
 * sides and below, and the document's size counts it. Its row carries the text alone; the renderer draws the block.
 */
export function measureLollipop(
  classifier: Classifier,
  theme: Theme,
  measurer: StringMeasurer,
  sprites: SpriteRegistry | undefined,
): MeasuredClassifier {
  const spriteDims = sprites === undefined ? undefined : spriteDimsLookupFor(sprites);
  const symbolInk = lollipopLabelInk(classifier, theme, measurer, spriteDims);
  return {
    width: LOLLIPOP_SIZE,
    height: LOLLIPOP_SIZE,
    rows: [{ text: classifier.display, y: 0, indent: 0 }],
    dividerYs: [],
    ...(symbolInk === undefined ? {} : { symbolInk }),
  };
}

/** `EntityImageAssociation.SIZE` (java:54) -- the `<> name` association
 *  diamond's half-extent on BOTH axes. */
const ASSOCIATION_DIAMOND_SIZE = 12;

/**
 * A2s R2h (cukaze-78-zija070): the `<> name` association diamond
 * (`CommandDiamondAssociation` -> `LeafType.ASSOCIATION`) is a fixed
 * `(SIZE*2, SIZE*2)` image -- `EntityImageAssociation#calculateDimensionSlow`
 * ignores the declared name entirely (never measured, and `drawU` paints
 * only the `UPolygon` diamond, never a label), so no text row is emitted.
 * Jar golden: cukaze-78's diamond node is 0.333333x0.333333in (24x24px).
 * @see ~/git/plantuml/.../svek/image/EntityImageAssociation.java:54,60-62
 */
export function measureAssociationDiamond(): MeasuredClassifier {
  return {
    width: ASSOCIATION_DIAMOND_SIZE * 2,
    height: ASSOCIATION_DIAMOND_SIZE * 2,
    rows: [],
    dividerYs: [],
  };
}

// ---------------------------------------------------------------------------
// cdd-T22 (E8): `circle`/`() "Name"` interface eye
// ---------------------------------------------------------------------------

/** `EntityImageDescription`'s sizing-time paint placeholder -- a LimitFinder
 *  ink walk over `CircleInterface2` never reads forecolor/backcolor/stroke
 *  (`leaf-sizing-consts.ts#INTERFACE_CIRCLE_SIZE`'s own doc comment: the
 *  shape "never reads ctx.getStroke()/getDeltaShadow()"), so any value
 *  satisfies `Paint`. Duplicated (not imported) --
 *  `leaf-sizing-entity.ts#SIZING_PLACEHOLDER_COLOR` is module-private in a
 *  file outside this task's write-set, matching `renderer-usymbol-entity.ts
 *  #ENTITY_STROKE_WIDTH`'s own established duplication precedent for the
 *  identical reason. */
const CIRCLE_SIZING_PLACEHOLDER_COLOR = '#000000';

/**
 * Sizing-time `EntityImageDescriptionParams` for a `circle`/`() "name"`
 * interface leaf -- keyword `'circle'` resolves to `USymbols.INTERFACE`
 * inside `EntityImageDescription`'s own constructor
 * (`EntityImageDescriptionSupport.ts:138`, mirroring `Entity.getUSymbol`'s
 * `LeafType.CIRCLE` -> `USymbols.INTERFACE` mapping,
 * `abel/Entity.java:415`), which in turn sets `hideText = true`
 * (`EntityImageDescription.java:137`) and draws the label BELOW the icon
 * rather than inside it -- see {@link measureCircleInterfaceInk}'s own doc
 * comment for why this needs a REAL `drawU` walk rather than analytic ink
 * math.
 *
 * A parallel assembly of the SAME upstream params
 * `renderer-usymbol-entity.ts#buildUsecaseActorEntityParams` builds for the
 * real draw -- not a call to it, matching that file's own "parallel
 * assembly" precedent (ADR-1/ADR-2) -- because this one runs at LAYOUT
 * time and uses placeholder paint, mirroring `leaf-sizing-entity.ts
 * #buildSizingEntityParams`'s established sizing-time convention.
 *
 * `links` (cdd-T22b): upstream's `Collection<Link> links` ctor param,
 * ALREADY FILTERED to links `contains(leaf)` (`EntityImageDescriptionLinkInfo`'s
 * own doc comment) -- unread by every sizing/ink caller (`getShield` is the
 * ONLY consumer, `EntityImageDescription.java:239-262`), so it defaults to
 * `[]` and every pre-existing caller stays byte-identical.
 */
function buildCircleInterfaceSizingParams(
  classifier: Classifier,
  theme: Theme,
  sprites: SpriteDimsLookup | undefined,
  links: readonly EntityImageDescriptionLinkInfo[] = [],
): EntityImageDescriptionParams {
  const { display } = classifier;
  const looks = descriptionLooks(classifier, resolveStyleStereotypeTags(classifier), theme);
  return {
    entity: { name: '', uid: '', qualifiedName: '', location: null, url: null },
    symbol: {
      keyword: 'circle',
      actorStyle: resolveActorStyle(undefined),
      componentStyle: mapComponentStyle(undefined),
    },
    labels: { codeName: display, displayText: display, stereotypeLabels: resolveVisibleStereotypeLabels(classifier) },
    paint: {
      forecolor: CIRCLE_SIZING_PLACEHOLDER_COLOR,
      backcolor: CIRCLE_SIZING_PLACEHOLDER_COLOR,
      roundCorner: 0,
      diagonalCorner: 0,
      deltaShadow: 0,
      stroke: looks.stroke,
      fontTitle: looks.fcTitle,
      fontBody: looks.fc,
      fontStereo: looks.fcStereo,
      titleAlignment: looks.titleAlignment,
      stereotypeAlignment: looks.stereotypeAlignment,
      wrapWidth: looks.wrapWidth,
      minimumWidth: looks.minimumWidth,
    },
    links,
    fixCircleLabelOverlapping: theme.fixCircleLabelOverlapping === true,
    atomImageResolverFor: sizingAtomImageResolverFor(sprites),
  };
}
// #lizard forgives -- one straight-line params-object assembly, mirrors
// `renderer-usymbol-entity.ts#buildUsecaseActorEntityParams`'s identical
// shape/length for the same reason.

/**
 * The ink extent of a `circle`/`() "name"` interface leaf's DRAWN shapes --
 * the union of the `CircleInterface2` icon and the label `desc` drawn BELOW
 * it (`EntityImageDescription.java:294-330`'s `hideText` branch), from a
 * REAL `LimitFinder` walk over the SAME `EntityImageDescription` instance
 * that would draw it -- mirrors `leaf-sizing-entity.ts
 * #measureUsecaseOrActorLeafInk`'s established "share the measurement
 * object" shape (SI14) exactly, duplicated here (not imported) because that
 * function's own symbol union is `'usecase' | 'actor'` and its host file is
 * outside this task's write-set.
 *
 * Not analytic (no hand-derived `space=8 + dimSmall.height` formula): a
 * `UEllipse`'s drawn top sits at `y + 0.5`, not `y`
 * (`.agent-notes/class-ink-shared-offset-groups.md` item (b) -- the SAME
 * surprise that forced the actor case onto this exact mechanism rather
 * than box math), so `CircleInterface2`'s `margin=1`-inset ellipse is
 * measured, not fitted.
 *
 * `undefined` when the walk records nothing, matching
 * `measureUsecaseOrActorLeafInk`'s own contract.
 */
function measureCircleInterfaceInk(
  classifier: Classifier,
  theme: Theme,
  measurer: StringMeasurer,
  sprites: SpriteDimsLookup | undefined,
): LeafSymbolInk | undefined {
  const bounder = new MeasurerStringBounder(measurer);
  const params = buildCircleInterfaceSizingParams(classifier, theme, sprites);
  const finder = LimitFinder.create(bounder, false);
  new EntityImageDescription(params).drawU(finder);
  const minX = finder.getMinX();
  if (!Number.isFinite(minX)) return undefined;
  return { minX, minY: finder.getMinY(), maxX: finder.getMaxX(), maxY: finder.getMaxY() };
}

/**
 * `LimitFinder#drawText`'s own text-height hack (`LimitFinder.java:217`:
 * `"y -= dim.getHeight() - 1.5;"`) shifts a `UText` draw's tracked `maxY`
 * to `baselineY + 1.5` -- NOT the raw baseline `SvgGraphics#drawText`
 * itself `ensureVisible`s (`SvgGraphics.java:757-758`: `"ensureVisible(x,
 * y); ensureVisible(x + textLength, y);"`, `y` un-adjusted). Undoing this
 * CITED constant (not fitting one) recovers the real degenerate-canvas
 * `ensureVisible` maxY.
 */
const LIMIT_FINDER_TEXT_MAXY_ADJUST = 1.5;

/**
 * cdd6-T2c (D4, item 1): {@link measureCircleInterfaceInk}'s `symbolInk` is
 * a `LimitFinder` walk, so its `maxY` carries the text-height hack above --
 * a `circle`/`() "name"` interface's label always sits BELOW the fixed
 * 18x18 icon (whose own drawn corner ends well above it), so the label's
 * `UText` draw always dominates `symbolInk.maxY`, making the `-1.5`
 * correction safe for every caller (jar-verified `rupigu-89-xabo757`/
 * `vabobu-24-temi990`, `.agent-notes/cdd5-T4a-circle-interface-ink-gap.md`).
 * `maxX` needs NO correction -- `LimitFinder#drawText` never shrinks the
 * width side (`addPoint(x + dim.getWidth(), ...)`, matching `SvgGraphics`'s
 * own `x + textLength`) -- jar-verified against `vabobu-24-temi990`'s own
 * conformant width. Consumed ONLY by `class-geo-builders-degenerate-ink.ts
 * #degenerateEnsureVisibleInk` (the degenerate canvas); `symbolInk` itself
 * stays unchanged for `class-ink-box.ts#addClassifierInk`'s non-degenerate
 * consumer.
 */
function measureCircleInterfaceEnsureVisible(
  symbolInk: LeafSymbolInk | undefined,
): { maxX: number; maxY: number } | undefined {
  if (symbolInk === undefined) return undefined;
  return { maxX: symbolInk.maxX, maxY: symbolInk.maxY - LIMIT_FINDER_TEXT_MAXY_ADJUST };
}

/**
 * Measure a `kind: 'circle'` classifier -- `() "Name"`/`circle X`
 * (`LeafType.CIRCLE`). E8 (`diagnosis/A2b-entity-groups.md`): upstream
 * routes it to `EntityImageDescription` with `USymbols.INTERFACE`
 * (`svek/GeneralImageBuilder.java:157-158`, `abel/Entity.java:415`), an
 * 18x18 fixed box (`leaf-sizing-consts.ts#INTERFACE_CIRCLE_SIZE`, jar-
 * verified against `conija-14-nuta580/svek-1.dot`'s `WIDTH="18.0"
 * HEIGHT="18.0"` node cell) regardless of label content, plus a label
 * drawn BELOW it -- not the generic name+members classifier box this
 * engine drew before this task (6 children: rect + badge ellipse + badge
 * path + text + 2 lines, vs jar's 2: ellipse + text).
 *
 * `measureLeafNode`'s `'circle'` case already returns the fixed 18x18 box
 * (`leaf-sizing.ts:124-135`) -- called here rather than hardcoding the
 * constant locally, since it is the SAME faithful entry point
 * `tryMeasureDescriptionLeaf` (`class-layout-generic-classifier.ts`)
 * already routes every OTHER descriptive USymbol leaf through.
 *
 * `rows[0].text` carries the label purely for the established "row[0]
 * carries the display text" convention `renderer-usymbol-entity.ts
 * #buildUsecaseActorEntityParams` reads (`classifier.rows[0]?.text ??
 * classifier.id`) -- `y`/`indent` are structurally required by
 * `MeasuredClassifier['rows']` but unconsumed on the real draw path,
 * exactly like {@link measureUsecaseOrActor}'s own row (see that
 * function's doc comment).
 */
export function measureCircleInterface(
  classifier: Classifier,
  theme: Theme,
  measurer: StringMeasurer,
  sprites?: SpriteRegistry,
): MeasuredClassifier {
  const fontSpec = { family: theme.fontFamily, size: theme.fontSize };
  const spriteDims = sprites !== undefined ? spriteDimsLookupFor(sprites) : undefined;
  const dim = measureLeafNode(
    { id: classifier.id, display: classifier.display, symbol: 'circle' },
    fontSpec,
    measurer,
    undefined,
    spriteDims,
  );
  const symbolInk = measureCircleInterfaceInk(classifier, theme, measurer, spriteDims);
  const ensureVisibleInk = measureCircleInterfaceEnsureVisible(symbolInk);
  const row = { text: classifier.display, y: dim.height / 2, indent: 0, italic: false };
  return {
    width: dim.width,
    height: dim.height,
    rows: [row],
    dividerYs: [],
    ...(symbolInk !== undefined ? { symbolInk } : {}),
    ...(ensureVisibleInk !== undefined ? { ensureVisibleInk } : {}),
  };
}

/**
 * cdd-T22b: the `hideText` "shield" margins DOT must reserve around this
 * leaf's icon cell -- `EntityImageDescription#getShield`
 * (`EntityImageDescription.java:239-262`), read by `SvekNode#shield()`
 * (`svek/SvekNode.java:220-227`) at DOT-node-build time, NOT at sizing or
 * draw time (T22's own residual note: this port declared a bare 18x18 node
 * with no reserved margin, ranking the graph 18-28px too tight).
 *
 * Builds the SAME sizing-time `EntityImageDescription` instance
 * {@link measureCircleInterfaceInk} does (placeholder paint, real
 * text/sprite atoms via the widened {@link buildCircleInterfaceSizingParams})
 * -- `getShield` reads only `this.stereo`/`this.desc`/`this.asSmall` (all
 * built by the ctor) plus `this.links`/`this.fixCircleLabelOverlapping`, so
 * no separate params shape is needed. `links` is the caller's
 * ALREADY-FILTERED `contains(leaf)` collection (`EntityImageDescriptionLinkInfo`'s
 * own doc comment) -- see `class-hidetext-shield.ts#linksTouching`.
 */
export function measureCircleInterfaceShield(
  classifier: Classifier,
  theme: Theme,
  measurer: StringMeasurer,
  sprites: SpriteDimsLookup | undefined,
  links: readonly EntityImageDescriptionLinkInfo[],
): Margins {
  const bounder = new MeasurerStringBounder(measurer);
  const params = buildCircleInterfaceSizingParams(classifier, theme, sprites, links);
  return new EntityImageDescription(params).getShield(bounder);
}
