/**
 * The merged styles of a class diagram's description leaves (csq T10): `GeneralImageBuilder` builds
 * `EntityImageDescription` for `CIRCLE`, `DESCRIPTION`, `USECASE` and `USECASE_BUSINESS` whatever the diagram
 * (`GeneralImageBuilder.java:162-180`), whose constructor merges three styles on the entity's own builder. They are
 * stored on the classifier once per render and copied to its geometry; `class-description-looks.ts` reads them for the
 * sizer and for the renderer.
 *
 * Upstream: `svek/image/EntityImageDescription.java:142-157`.
 */
import { KEYWORD_TO_SYMBOL, type USymbol } from '../../core/descriptive-keywords.js';
import { descriptionLeafUSymbol } from '../../core/decoration/symbol/usymbol-resolve.js';
import type { UStroke } from '../../core/klimt/UStroke.js';
import type { Style } from '../../core/style/Style.js';
import type { StyledQuery } from '../../core/style/StyledQuery.js';
import type { StyleQuery } from '../../core/style/StyleQuery.js';
import {
  getDescriptionStyles,
  getQueryStereo,
  getQueryTitle,
  getStyleQuery,
} from '../../core/svek/image/EntityImageDescriptionStyle.js';
import type { Theme } from '../../core/theme.js';
import type { Classifier } from './ast.js';
import { CLASS_STYLE_NAME, entityBuilderOf } from './class-style-builders.js';

/** The three styles of one description leaf, each with the query that asked for it. */
export interface ClassDescriptionStyles {
  /** `styleTitle`: the box, the name's font and the texts' alignment. */
  readonly styleTitle: StyledQuery;
  /** `styleStereo`: the stereotype's font and alignment. */
  readonly styleStereo: StyledQuery;
  /** `style`: the description's font, wrap width, minimum width and separators. */
  readonly style: StyledQuery;
  /** `styleTitle.getStroke(colors)` (`EntityImageDescription.java:168`). */
  readonly stroke: UStroke;
}

/** What a classifier and its geometry share for the `EntityImageDescription` gate. */
type USymbolLeaf = Pick<Classifier, 'kind' | 'usymbol'>;

/**
 * Whether the class engine draws this leaf through `EntityImageDescription` (`GeneralImageBuilder.java:162-180`):
 * every usecase and circle, and every `descriptive` leaf but a port (`EntityImagePort`, `GeneralImageBuilder.java
 * :122-127`). `renderer-usymbol-entity.ts#usesClassUSymbolEntity` documents each widening.
 */
export function isClassUSymbolEntity(leaf: USymbolLeaf): boolean {
  if (leaf.kind === 'usecase' || leaf.kind === 'circle') return true;
  if (leaf.kind !== 'descriptive' || leaf.usymbol === undefined) return false;
  return KEYWORD_TO_SYMBOL.get(leaf.usymbol) !== 'port';
}

/**
 * The leaf's symbol keyword (`Entity#getUSymbol`, `Entity.java:413-423`); `renderer-usymbol-entity.ts
 * #resolveSymbolKeyword` documents the raw-keyword normalisation.
 */
export function classUSymbolKeyword(leaf: USymbolLeaf): USymbol {
  if (leaf.kind === 'usecase' && leaf.usymbol === undefined) return 'usecase';
  if (leaf.kind === 'circle') return 'circle';
  const raw = leaf.usymbol;
  if (raw === undefined) return 'actor';
  return KEYWORD_TO_SYMBOL.get(raw) ?? (raw as USymbol);
}

function stylesOf(classifier: Classifier, theme: Theme): ClassDescriptionStyles | undefined {
  const { entity } = classifier;
  const builder = entityBuilderOf(classifier);
  if (entity === undefined || builder === undefined) return undefined;
  const symbol = entity.getUSymbol() ?? descriptionLeafUSymbol(classUSymbolKeyword(classifier), theme);
  if (symbol === undefined) return undefined;
  const stereotype = entity.getStereotype();
  const merged = getDescriptionStyles(builder, CLASS_STYLE_NAME, symbol, stereotype, entity.getColors());
  if (merged.styleTitle === undefined || merged.styleStereo === undefined || merged.style === undefined)
    return undefined;
  const styled = (style: Style, query: StyleQuery): StyledQuery => ({ style, query });
  return {
    styleTitle: styled(merged.styleTitle, getQueryTitle(CLASS_STYLE_NAME, symbol).withStereotype(stereotype)),
    styleStereo: styled(merged.styleStereo, getQueryStereo(CLASS_STYLE_NAME, symbol, stereotype)),
    style: styled(merged.style, getStyleQuery(CLASS_STYLE_NAME, symbol).withStereotype(stereotype)),
    stroke: merged.styleTitle.getStroke(entity.getColors()),
  };
}

/** Stores each description leaf's {@link ClassDescriptionStyles}; a hand-built classifier has no entity and none. */
export function annotateDescriptionStyles(classifiers: readonly Classifier[], theme: Theme): void {
  for (const classifier of classifiers) {
    if (!isClassUSymbolEntity(classifier)) continue;
    const styles = stylesOf(classifier, theme);
    if (styles !== undefined) classifier.descriptionStyles = styles;
  }
}
