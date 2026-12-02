/**
 * Style reads shared by every engine that draws through `SvekEdge` and the
 * description-family entity images: a `Style` value as this renderer's
 * `Paint`, its `FontConfiguration`, and the arrow / cardinality styles of one
 * link's builder. Moved here from `diagrams/description/description-entity-style.ts`
 * (cogr T4h2 gate fix) so that class reads them without a diagrams-to-diagrams
 * import (`tests/architecture/layering.test.ts`, rule 2).
 */
import { HColorGradient } from '../klimt/color/HColorGradient.js';
import { HColorSet } from '../klimt/color/HColorSet.js';
import { HColorSimple } from '../klimt/color/HColorSimple.js';
import { bridgeFontConfiguration } from '../klimt/font/FontConfigurationBridge.js';
import type { FontConfiguration } from '../klimt/shape/UText.js';
import type { Paint } from '../paint.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import type { PName } from './PName.js';
import type { SName } from './SName.js';
import type { Style } from './Style.js';
import type { StyleBuilder } from './StyleBuilder.js';
import { StyleQueries } from './StyleQueries.js';
import { ValueColor } from './ValueColor.js';

/**
 * `style.value(name).asColor(set)`, as this renderer's `Paint`; `undefined` where the style has no colour value.
 * Shared: class (`renderer-usymbol-entity-style.ts`, `renderer-edge.ts`) and description read it, so a change here moves
 * both engines.
 */
export function stylePaint(style: Style | undefined, name: PName): Paint | undefined {
  if (style === undefined) return undefined;
  const value = style.value(name);
  // A `ValueColor` (an `eventuallyOverride(colors)` entry) always holds a colour, and its `asString` throws
  // (`ValueColor.java:45-46`).
  if (!(value instanceof ValueColor) && value.asString() === '') return undefined;
  const color = value.asColor(HColorSet.instance());
  return color instanceof HColorSimple || color instanceof HColorGradient ? color.asPaint() : undefined;
}

/**
 * `Style#getFontConfiguration(set)` as the renderer's and the sizer's one `FontConfiguration`: defined for every
 * defined style, so a caller holding a `Style` reads a font with no assertion.
 */
export function styleFont(style: Style): FontConfiguration;
export function styleFont(style: Style | undefined): FontConfiguration | undefined;
export function styleFont(style: Style | undefined): FontConfiguration | undefined {
  return style === undefined ? undefined : bridgeFontConfiguration(style.getFontConfiguration(HColorSet.instance()));
}

/**
 * `getDefaultStyleDefinition(stereotype).getMergedStyle(link.getStyleBuilder())` (`SvekEdge.java:843-846,899-900`) and
 * `getStyleArrowCardinality` (`GraphvizImageBuilder.java:124-130,237`) over one builder, for any diagram type that
 * draws its links through `SvekEdge` (`diagram` is its `getStyleName`).
 */
export function linkStylesOf(
  builder: StyleBuilder,
  stereotype: Stereotype | undefined,
  diagram: SName,
): { arrowStyle: Style | undefined; cardinalityStyle: Style | undefined } {
  // ARROW_CARDINALITY.add(diagram) (GraphvizImageBuilder.java:124)
  const cardinality = StyleQueries.ARROW_CARDINALITY.add(diagram);
  return {
    arrowStyle: linkArrowStyleOf(builder, stereotype, diagram),
    cardinalityStyle: builder.getMergedStyle(cardinality.withStereotype(stereotype)),
  };
}

/**
 * The arrow half of {@link linkStylesOf} alone, `StyleQueries.ARROW.add(diagram)` with the stereotype
 * (`GraphvizImageBuilder.java:116`, `SvekEdge.java:843-846`): the reader of a site that merges no cardinality style,
 * such as the svek label's wrap width (`SvekEdge.java:289-294`).
 */
export function linkArrowStyleOf(
  builder: StyleBuilder,
  stereotype: Stereotype | undefined,
  diagram: SName,
): Style | undefined {
  return builder.getMergedStyle(StyleQueries.ARROW.add(diagram).withStereotype(stereotype));
}
