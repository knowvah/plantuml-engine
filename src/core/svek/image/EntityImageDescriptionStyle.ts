/**
 * The style part of `EntityImageDescription` (dsq D3): the three styles its constructor merges on the entity's builder
 * (`EntityImageDescription.java:142-157`) and `getStyleQuery` (`:111-113`). The drawing half lives in
 * `EntityImageDescription.ts`, which still takes resolved values (its module doc); these are module functions, as
 * `EntityImageStateCommon.ts` holds state's queries (ssq D3), because that class has no `Entity` seam yet (#302).
 * Upstream has no methods by these names: `getQueryTitle` is the constructor's `queryTitle` local, `getQueryStereo` its
 * inline stereotype query, `getDescriptionStyles` the three merges. Where the builder merges nothing upstream NPEs on
 * the next read (`styleTitle.value(...)`, `:159`); these answer the style absent instead, and the caller reads the leaf
 * as unstyled (`description-entity-style.ts#leafStylesOf`). The default skin's `root` entry always merges, so no
 * parsed diagram reaches that case.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageDescription.java:111-157
 */
import type { Colors } from '../../abel/Colors.js';
import type { USymbol } from '../../decoration/symbol/USymbol.js';
import { USymbolActorBusiness } from '../../decoration/symbol/USymbolActorBusiness.js';
import type { Stereotype } from '../../stereo/Stereotype.js';
import type { SName } from '../../style/SName.js';
import type { Style } from '../../style/Style.js';
import type { StyleBuilder } from '../../style/StyleBuilder.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import { usymbolSNames } from '../../style/usymbol-snames.js';

/** The three styles `EntityImageDescription`'s constructor reads; absent where the builder merges none. */
export interface EntityImageDescriptionStyles {
  /** `styleTitle` (`EntityImageDescription.java:150-151`). */
  readonly styleTitle?: Style;
  /** `styleStereo` (`EntityImageDescription.java:153-154`). */
  readonly styleStereo?: Style;
  /** `style` (`EntityImageDescription.java:156-157`). */
  readonly style?: Style;
}

/** @see EntityImageDescription.java:111-113 */
export function getStyleQuery(styleName: SName, symbol: USymbol): StyleQuery {
  return StyleQueries.ELEMENT.add(styleName).addSNames(...usymbolSNames(symbol));
}

/** `queryTitle`: a business actor's own signature, else the symbol's `title`. @see EntityImageDescription.java:142-147 */
export function getQueryTitle(styleName: SName, symbol: USymbol): StyleQuery {
  if (symbol instanceof USymbolActorBusiness) return StyleQueries.ACTOR_BUSINESS_TITLE.add(styleName);

  return StyleQueries.ELEMENT.add(styleName)
    .addSNames(...usymbolSNames(symbol))
    .add('title');
}

/** The stereotype's own query. @see EntityImageDescription.java:153-154 */
export function getQueryStereo(styleName: SName, symbol: USymbol, stereotype: Stereotype | undefined): StyleQuery {
  return StyleQueries.STEREOTYPE.add(styleName)
    .addSNames(...usymbolSNames(symbol))
    .forStereotypeItself(stereotype);
}

/**
 * `styleTitle`, `styleStereo` and `style`, merged on `builder` (`getEntity().getCurrentStyleBuilder()`), the title and
 * body each `.eventuallyOverride(colors)` as upstream applies it (the stereotype style is not).
 * @see EntityImageDescription.java:149-157
 */
export function getDescriptionStyles(
  builder: StyleBuilder,
  styleName: SName,
  symbol: USymbol,
  stereotype: Stereotype | undefined,
  colors: Colors | undefined,
): EntityImageDescriptionStyles {
  const styleTitle = builder
    .getMergedStyle(getQueryTitle(styleName, symbol).withStereotype(stereotype))
    ?.eventuallyOverride(colors);
  const styleStereo = builder.getMergedStyle(getQueryStereo(styleName, symbol, stereotype));
  const style = builder
    .getMergedStyle(getStyleQuery(styleName, symbol).withStereotype(stereotype))
    ?.eventuallyOverride(colors);
  return {
    ...(styleTitle === undefined ? {} : { styleTitle }),
    ...(styleStereo === undefined ? {} : { styleStereo }),
    ...(style === undefined ? {} : { style }),
  };
}
