/**
 * `ClusterHeader` — the title block of a group and the `(int)` size of the title table the DOT reserves for it
 * (`ClusterDotString` writes `getTitleAndAttributeWidth()` by `getTitleAndAttributeHeight() - 5`).
 *
 * Port notes (laep T2b): the legend (`DecorateEntityImage`) and the visibility modifier
 * are branches no legacy activity group reaches (a partition has none of them), and throw
 * `unported:` rather than answer a guess. The group's diagram type is read from the skin param by upstream; here the
 * caller passes the style name, and the STATE stereotype suppression reads the group's diagram type.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterHeader.java:56-215
 */
import type { Entity } from '../abel/Entity.js';
import { GroupType } from '../abel/GroupType.js';
import { DiagramType as UpstreamDiagramType } from '../diagram-type-set.js';
import type { PortionShower } from '../cucadiagram/PortionShower.js';
import { makeAtomImageResolverFor } from '../creole-atoms-image-resolver.js';
import { Display } from '../klimt/creole/Display.js';
import type { FontConfiguration } from '../klimt/shape/UText.js';
import { bridgeFontConfiguration } from '../klimt/font/FontConfigurationBridge.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { TextBlockUtils } from '../klimt/shape/TextBlockUtils.js';
import { spriteDimsLookupFor } from '../sprite-commands.js';
import type { SName } from '../style/SName.js';
import { usymbolSNames } from '../style/usymbol-snames.js';
import type { Style } from '../style/Style.js';
import { StyleQueries } from '../style/StyleQueries.js';
import type { StyleQuery } from '../style/StyleQuery.js';
import type { LeafImageSkinParam } from './image/AbstractEntityImage.js';
import { buildStereo, resolveStereotypeSprite } from './image/EntityImageDescriptionDelegates.js';
import { Cluster } from './Cluster.js';
import type { SvekSkinParam } from './svek-skin-param.js';

/** What a group's header reads off `g.getSkinParam()`. */
export type ClusterHeaderSkinParam = LeafImageSkinParam & Pick<SvekSkinParam, 'getSprites'>;

/** @see ClusterHeader.java:58-59 */
export interface ClusterHeaderResult {
  readonly titleAndAttributeWidth: number;
  readonly titleAndAttributeHeight: number;
  readonly title: TextBlock;
  readonly stereo: TextBlock;
}

/**
 * The members of the group entity the title and stereotype queries read; description's entity-less test nodes pass
 * an adapter (dsq D2).
 */
export type ClusterHeaderGroup = Pick<Entity, 'getGroupType' | 'getUSymbol' | 'getStereotype' | 'getStereostyles'>;

/** `getSignature` (`ClusterHeader.java:152-165`), the title's query: the state name, a symbol's composite title, the package's. */
function getSignature(styleName: SName, g: ClusterHeaderGroup): StyleQuery {
  if (g.getGroupType() === GroupType.STATE) return StyleQueries.STATEDIAG_STATE_NAME; // ClusterHeader.java:156-157
  const symbol = g.getUSymbol();
  if (symbol !== undefined) {
    return StyleQueries.COMPOSITE_TITLE.add(styleName).addSNames(...usymbolSNames(symbol)); // :158-159
  }
  if (g.getGroupType() === GroupType.PACKAGE) return StyleQueries.PACKAGE_TITLE.add(styleName); // ClusterHeader.java:162-163

  return StyleQueries.COMPOSITE_TITLE.add(styleName); // ClusterHeader.java:164-165
}

/** {@link getStyle}'s query, for a caller that keeps it with the style (class, csq T11). @see ClusterHeader.java:146-149 */
export function getStyleQuery(styleName: SName, g: ClusterHeaderGroup): StyleQuery {
  return getSignature(styleName, g).withStereotype(g.getStereotype()).withStereostyles(g.getStereostyles());
}

/** The title's merged style, with the stereotype and stereostyles. @see ClusterHeader.java:145-150 */
export function getStyle(
  styleName: SName,
  g: ClusterHeaderGroup,
  skinParam: Pick<LeafImageSkinParam, 'getCurrentStyleBuilder'>,
): Style {
  const style = skinParam.getCurrentStyleBuilder().getMergedStyle(getStyleQuery(styleName, g));
  if (style === undefined) throw new Error('NullPointerException: no title style merged for the group');
  return style;
}

/** {@link getStereoStyle}'s query. @see ClusterHeader.java:210-213 */
export function getStereoStyleQuery(styleName: SName, g: ClusterHeaderGroup): StyleQuery {
  return Cluster.getDefaultStyleDefinition(styleName, g.getUSymbol(), g.getGroupType()).forStereotypeItself(
    g.getStereotype(),
  );
}

/**
 * The stereotype labels' style: the group's default definition for its own `USymbol` and `GroupType`, for the
 * stereotype itself, on the diagram's builder.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterHeader.java:210-214
 */
export function getStereoStyle(
  styleName: SName,
  g: ClusterHeaderGroup,
  skinParam: Pick<LeafImageSkinParam, 'getCurrentStyleBuilder'>,
): Style {
  const style = skinParam.getCurrentStyleBuilder().getMergedStyle(getStereoStyleQuery(styleName, g));
  if (style === undefined) throw new Error('NullPointerException: no stereotype style merged for the group');
  return style;
}

/** The title's font, the group's own colours over its style's. @see ClusterHeader.java:121-123 */
function titleFontOf(styleName: SName, g: Entity, skinParam: LeafImageSkinParam): FontConfiguration {
  const style = getStyle(styleName, g, skinParam);
  return bridgeFontConfiguration(style.getFontConfiguration(skinParam.getIHtmlColorSet(), g.getColors()));
}

/** `getTitleBlock`: `label.create9(fontConfiguration, alignment, g.getSkinParam(), style.wrapWidth())` -- upstream
 *  927f7531ddf wraps the title at the title style's `MaximumWidth`. @see ClusterHeader.java:116-143 */
function getTitleBlock(styleName: SName, g: Entity, skinParam: LeafImageSkinParam): TextBlock {
  const label = g.getDisplay();
  const style = getStyle(styleName, g, skinParam);
  const fontConfiguration = titleFontOf(styleName, g, skinParam);
  const alignment = style.getHorizontalAlignment() ?? HorizontalAlignment.LEFT;
  if (g.getVisibilityModifier() !== undefined) throw new Error('unported: ClusterHeader visibility modifier');

  return label.create9(
    { fontConfiguration, spriteContainer: skinParam, atomOps: skinParam.atomOps },
    alignment,
    style.wrapWidth(),
  );
}

/** The labels `getStereoBlockWithoutLegend` draws, none when the block is empty. @see ClusterHeader.java:183-208 */
function drawnStereotypeLabels(
  g: Entity,
  skinParam: LeafImageSkinParam,
  portionShower: PortionShower,
): readonly string[] {
  const stereotype = g.getStereotype();
  if (stereotype === undefined) return [];

  // A composite state with no USymbol is drawn by `Cluster#drawUState`, which never paints the stereotype block.
  if (g.getDiagramType() === UpstreamDiagramType.STATE && g.getUSymbol() === undefined) return []; // ClusterHeader.java:194-195

  if (stereotype.getLabels(skinParam.guillemet()).length === 0) return [];

  return portionShower.getVisibleStereotypeLabels(g) ?? [];
}

/**
 * `stereotype.getSprite(skinParam)`: the sprite a stereotype names, at its scale; undefined when the diagram has none
 * of
 * that name. Never asked for a state with no `USymbol` (`ClusterHeader.java:194-195`).
 * @see Stereotype.java:109-118
 */
function getSpriteBlock(
  g: Entity,
  skinParam: ClusterHeaderSkinParam,
  fontConfiguration: FontConfiguration,
): TextBlock | undefined {
  const stereotype = g.getStereotype();
  const name = stereotype?.getSpriteName();
  if (stereotype === undefined || name === undefined) return undefined;
  if (g.getDiagramType() === UpstreamDiagramType.STATE && g.getUSymbol() === undefined) return undefined;

  const sprites = skinParam.getSprites();
  const ref = { name, scale: stereotype.getSpriteScale(), color: stereotype.getHtmlColor() };
  const sprite = resolveStereotypeSprite(ref, spriteDimsLookupFor(sprites));
  if (sprite === undefined) return undefined;

  return buildStereo([], fontConfiguration, makeAtomImageResolverFor(sprites)(fontConfiguration), sprite);
}

/** `getStereoBlockWithoutLegend`. @see ClusterHeader.java:182-220 */
function getStereoBlock(
  styleName: SName,
  g: Entity,
  skinParam: ClusterHeaderSkinParam,
  portionShower: PortionShower,
): TextBlock {
  const legend = g.getLegend();
  if (legend !== undefined && !legend.isNull()) throw new Error('unported: ClusterHeader legend');

  const sprite = getSpriteBlock(g, skinParam, titleFontOf(styleName, g, skinParam));
  if (sprite !== undefined) return sprite;

  const visibleStereotypes = drawnStereotypeLabels(g, skinParam, portionShower);
  if (visibleStereotypes.length === 0) return TextBlockUtils.empty(0, 0);

  const style = getStereoStyle(styleName, g, skinParam);
  const fontConfiguration = bridgeFontConfiguration(style.getFontConfiguration(skinParam.getIHtmlColorSet()));
  const horizontalAlignment = getStyle(styleName, g, skinParam).getHorizontalAlignment() ?? HorizontalAlignment.LEFT;
  return Display.create(visibleStereotypes).create(
    { fontConfiguration, spriteContainer: skinParam, atomOps: skinParam.atomOps },
    horizontalAlignment,
  );
}

/**
 * `g.getStateDescription(skinParam).calculateDimension(stringBounder)`: 0x0 with no body line (`TextBlockEmpty`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/Entity.java:614-633
 */
function stateDescriptionDim(
  g: Entity,
  skinParam: LeafImageSkinParam,
  stringBounder: StringBounder,
): { width: number; height: number } {
  const dim = g.getStateDescription(skinParam).calculateDimension(stringBounder);
  return { width: dim.getWidth(), height: dim.getHeight() };
}

/**
 * The constructor: the merged stereotype-and-title block, and its `(int)` size when it has a width, plus the
 * symbol's shape supplements.
 * @see ClusterHeader.java:75-98
 */
export function createClusterHeader(
  g: Entity,
  styleName: SName,
  skinParam: ClusterHeaderSkinParam,
  portionShower: PortionShower,
  stringBounder: StringBounder,
): ClusterHeaderResult {
  const title = getTitleBlock(styleName, g, skinParam);
  const stereo = getStereoBlock(styleName, g, skinParam, portionShower);
  const alignment = getStyle(styleName, g, skinParam).getHorizontalAlignment() ?? HorizontalAlignment.LEFT;
  const dimLabel = TextBlockUtils.mergeTB(stereo, title, alignment).calculateDimension(stringBounder);
  let titleAndAttributeWidth = 0;
  let titleAndAttributeHeight = 0;
  if (dimLabel.getWidth() > 0) {
    const dimAttribute = stateDescriptionDim(g, skinParam, stringBounder);
    const marginForFields = dimAttribute.height > 0 ? MARGIN : 0;
    const uSymbol = g.getUSymbol();
    const suppHeightBecauseOfShape = uSymbol === undefined ? 0 : uSymbol.suppHeightBecauseOfShape();
    const suppWidthBecauseOfShape = uSymbol === undefined ? 0 : uSymbol.suppWidthBecauseOfShape();
    titleAndAttributeWidth = Math.trunc(Math.max(dimLabel.getWidth(), dimAttribute.width)) + suppWidthBecauseOfShape;
    titleAndAttributeHeight = Math.trunc(
      dimLabel.getHeight() + dimAttribute.height + marginForFields + suppHeightBecauseOfShape,
    );
  }
  return { titleAndAttributeWidth, titleAndAttributeHeight, title, stereo };
}

/** `IEntityImage.MARGIN`. @see IEntityImage.java:45 */
const MARGIN = 5;
