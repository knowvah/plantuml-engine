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
import { type LeafSymbolInk } from '../../core/svek/image/leaf-sizing.js';
import type { MeasuredClassifier } from './class-layout-helpers.js';
import { LOLLIPOP_SIZE } from './class-lollipop.js';
import { drawLollipopDesc, lollipopDesc, lollipopFont } from './class-shape-leaf.js';
import { spriteDimsLookupFor, type SpriteRegistry } from '../../core/sprite-commands.js';
import type { Theme } from '../../core/theme.js';
import { sizingAtomImageResolverFor } from '../../core/svek/image/leaf-sizing-entity.js';
import { LimitFinder } from '../../core/klimt/drawing/LimitFinder.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import type { SpriteDimsLookup } from '../../core/creole-atoms.js';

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
 *  `leaf-sizing-entity.ts#SIZING_PLACEHOLDER_COLOR` is module-private. */
const CIRCLE_SIZING_PLACEHOLDER_COLOR = '#000000';
