/**
 * `new EntityImageDescription(entity, portionShower, links, bibliotekon)`: the constructor's reads off the `Entity` and
 * its skin param, handed to `EntityImageDescription.ts` as the params object that class takes.
 *
 * `links` is not a parameter: upstream scans the diagram's links for the ones that contain the leaf
 * (`EntityImageDescription.java:294-320`), which `EntityImageDescriptionLinkScan.ts#linkInfosOf` reads off the leaf's
 * own diagram.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageDescription.java:119-237
 */
import type { Entity } from '../../abel/Entity.js';
import type { PortionShower } from '../../cucadiagram/PortionShower.js';
import { makeAtomImageResolverFor } from '../../creole-atoms-image-resolver.js';
import type { USymbol } from '../../decoration/symbol/USymbol.js';
import { ComponentStyle, componentStyleToUSymbol } from '../../decoration/symbol/USymbols.js';
import { HorizontalAlignment } from '../../klimt/geom/HorizontalAlignment.js';
import { UStroke } from '../../klimt/UStroke.js';
import { IllegalStateException } from '../../real/AbstractReal.js';
import { spriteDimsLookupFor } from '../../sprite-registry.js';
import type { Stereotype } from '../../stereo/Stereotype.js';
import { GUILLEMET_DOUBLE_COMPARATOR, GUILLEMET_NONE } from '../../stereo/StereotypeDecoration.js';
import { checkedStyleBuilder } from '../../style/checked-style-builder.js';
import type { Style } from '../../style/Style.js';
import { styleFont, stylePaint } from '../../style/style-reads.js';
import { PAINT_NONE } from '../../svg.js';
import { resolveTextEscapes } from '../../text-escapes.js';
import { getStyleName } from '../diagram-type-style-name.js';
import type { SvekSkinParam } from '../svek-skin-param.js';
import type { LeafImageSkinParam } from './AbstractEntityImage.js';
import {
  EntityImageDescription,
  getDescriptionStyles,
  type EntityImageDescriptionLabels,
  type EntityImageDescriptionPaint,
  type EntityImageDescriptionParams,
  type HexagonPolygon,
} from './EntityImageDescription.js';
import { resolveStereotypeSprite } from './EntityImageDescriptionDelegates.js';
import { linkInfosOf } from './EntityImageDescriptionLinkScan.js';
import { entityDecorationOf } from './leaf-entity-params.js';

/** The skin param the constructor reads: the leaf images' own, and the diagram's sprites (`ISkinSimple#getSprite`). */
export type DescriptionImageSkinParam = LeafImageSkinParam & Pick<SvekSkinParam, 'getSprites'>;

/** The node `drawHexagon` reads its polygon off (`bibliotekon.getNode(getEntity())`, `:337`). */
export interface HexagonBibliotekon {
  getNode(entity: Entity): { getPolygon(): HexagonPolygon | undefined } | undefined;
}

/** `SkinParam#componentStyle`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:850-862 */
function componentStyleOf(skinParam: DescriptionImageSkinParam): ComponentStyle {
  if (skinParam.strictUmlStyle()) return ComponentStyle.UML2;

  const value = skinParam.getValue('componentstyle')?.toLowerCase();
  if (value === 'uml1') return ComponentStyle.UML1;
  if (value === 'uml2') return ComponentStyle.UML2;
  if (value === 'rectangle') return ComponentStyle.RECTANGLE;
  return ComponentStyle.UML2;
}

/** `SkinParam#fixCircleLabelOverlapping`: `isTrue("fixcirclelabeloverlapping")`. @see SkinParam.java:1221-1223 */
function fixCircleLabelOverlappingOf(skinParam: DescriptionImageSkinParam): boolean {
  return skinParam.getValue('fixcirclelabeloverlapping')?.toLowerCase() === 'true';
}

/** `getUSymbol(entity)`. @see EntityImageDescription.java:230-237 */
function getUSymbol(entity: Entity, skinParam: DescriptionImageSkinParam): USymbol {
  return entity.getUSymbol() ?? componentStyleToUSymbol(componentStyleOf(skinParam));
}

/** The three merged styles; upstream dereferences each (`:163`), so a builder that merges none is an error. */
function stylesOf(entity: Entity, symbol: USymbol): { styleTitle: Style; styleStereo: Style; style: Style } {
  const { styleTitle, styleStereo, style } = getDescriptionStyles(
    checkedStyleBuilder(entity.getCurrentStyleBuilder()),
    getStyleName(entity.getDiagramType()),
    symbol,
    entity.getStereotype(),
    entity.getColors(),
  );
  if (styleTitle === undefined || styleStereo === undefined || style === undefined)
    throw new IllegalStateException(`no style merges for the description leaf ${entity.getName()}`);
  return { styleTitle, styleStereo, style };
}

/**
 * `forecolor` … `defaultAlign` and the sizes `desc` and `name` read off the two styles (`:163-175, 185-191, 207-214`).
 * `backcolor` is the title style's: `eventuallyOverride(colors)` already put the entity's `BACK` there
 * (`Style.java:215-217`), which is what `:165-167` reads first.
 */
function paintOf(
  entity: Entity,
  skinParam: DescriptionImageSkinParam,
  styles: ReturnType<typeof stylesOf>,
): EntityImageDescriptionPaint {
  const { styleTitle, styleStereo, style } = styles;
  return {
    forecolor: stylePaint(styleTitle, 'LineColor') ?? PAINT_NONE,
    backcolor: stylePaint(styleTitle, 'BackGroundColor') ?? PAINT_NONE,
    roundCorner: styleTitle.value('RoundCorner').asDouble(),
    diagonalCorner: styleTitle.value('DiagonalCorner').asDouble(),
    deltaShadow: styleTitle.getShadowing(),
    stroke: styleTitle.getStroke(entity.getColors()),
    fontTitle: styleFont(styleTitle),
    fontBody: styleFont(style),
    fontStereo: styleFont(styleStereo),
    // `ValueNull#asHorizontalAlignment` is LEFT (`ValueNull.java:92-94`).
    titleAlignment: styleTitle.getHorizontalAlignment() ?? HorizontalAlignment.LEFT,
    stereotypeAlignment: styleStereo.getHorizontalAlignment() ?? HorizontalAlignment.LEFT,
    minimumWidth: style.value('MinimumWidth').asDouble(),
    minimumWidthTitle: styleTitle.value('MinimumWidth').asDouble(),
    wrapWidthTitle: styleTitle.wrapWidth().getMaxWidth(),
    // `BodyEnhancedAbstract#getDefaultThickness`: the body style's `LineThickness` (`:188-191`).
    defaultThickness: style.getStroke().getThickness(),
    wrapWidth: style.wrapWidth().getMaxWidth(),
    guillemet: skinParam.guillemet(),
  };
}

/**
 * The visible labels, as `stereo` prints them and as `skinparam guillemet false` does: `portionShower
 * .getVisibleStereotypeLabels(entity)` answers the `DOUBLE_COMPARATOR` labels, and the two lists `Stereotype#getLabels`
 * cuts align index for index. No label at all leaves `stereo` empty (`:196-198`).
 */
function stereotypeLabelsOf(
  entity: Entity,
  stereotype: Stereotype | undefined,
  portionShower: PortionShower,
): Pick<EntityImageDescriptionLabels, 'stereotypeLabels' | 'stereotypeRawLabels'> {
  if (stereotype?.getLabel(GUILLEMET_DOUBLE_COMPARATOR) === undefined) return { stereotypeLabels: [] };

  const visible = new Set(portionShower.getVisibleStereotypeLabels(entity) ?? []);
  const raw = stereotype.getLabels(GUILLEMET_DOUBLE_COMPARATOR);
  const shown = stereotype.getLabels(GUILLEMET_NONE).map((label) => resolveTextEscapes(label));
  const keep = raw.map((label) => visible.has(label));
  return {
    stereotypeLabels: shown.filter((_label, i) => keep[i]),
    stereotypeRawLabels: raw.filter((_label, i) => keep[i]),
  };
}

/** `stereotype.getSprite(getSkinParam())`, which replaces the labels when it answers (`:194-195`). */
function stereotypeSpriteOf(
  stereotype: Stereotype | undefined,
  skinParam: DescriptionImageSkinParam,
): Pick<EntityImageDescriptionLabels, 'stereotypeSprite'> {
  const name = stereotype?.getSpriteName();
  if (stereotype === undefined || name === undefined) return {};

  const ref = { name, scale: stereotype.getSpriteScale(), color: stereotype.getHtmlColor() };
  const sprite = resolveStereotypeSprite(ref, spriteDimsLookupFor(skinParam.getSprites()));
  return sprite === undefined ? {} : { stereotypeSprite: sprite };
}

/** `this.url = entity.getUrl99()` (`:139`), as the fields `startUrl` reads. */
function urlOf(entity: Entity): EntityImageDescriptionParams['entity']['url'] {
  const url = entity.getUrl99();
  return url === undefined ? null : { url: url.getUrl(), tooltip: url.getTooltip() };
}

/** The group `drawU` opens, the url it wraps the drawing in, and `isHidden` (`:139, 322-333`). */
function entityOf(entity: Entity): EntityImageDescriptionParams['entity'] {
  const decoration = entityDecorationOf(entity);
  return {
    ...decoration,
    location: decoration.location ?? null,
    url: urlOf(entity),
    isHidden: () => entity.isHidden(),
  };
}

/** What the creole of `name`, `desc` and `stereo` draws a sprite or an emoji with: the diagram's own registry. */
function atomSeamsOf(
  skinParam: DescriptionImageSkinParam,
  styleTitle: Style,
): Pick<EntityImageDescriptionParams, 'atomImageResolverFor' | 'emojiArtwork'> {
  const sprites = skinParam.getSprites();
  const emoji = sprites.emoji;
  // A sprite atom's ambient stroke is the border's own thickness (`SvgNanoParser.java:187-215`).
  const ambient = UStroke.withThickness(styleTitle.getStroke().getThickness());
  return {
    atomImageResolverFor: makeAtomImageResolverFor(sprites, ambient),
    ...(emoji === undefined ? {} : { emojiArtwork: (unicode: string): string | undefined => emoji.get(unicode) }),
  };
}

/** The constructor's reads. @see EntityImageDescription.java:119-216 */
export function entityImageDescriptionParamsOf(
  entity: Entity,
  skinParam: DescriptionImageSkinParam,
  portionShower: PortionShower,
  bibliotekon: HexagonBibliotekon,
): EntityImageDescriptionParams {
  const symbol = getUSymbol(entity, skinParam);
  const stereotype = entity.getStereotype();
  const styles = stylesOf(entity, symbol);
  return {
    entity: entityOf(entity),
    symbol,
    labels: {
      codeName: entity.getName(),
      displayText: entity.getDisplay().asList().join('\n'),
      ...stereotypeLabelsOf(entity, stereotype, portionShower),
      ...stereotypeSpriteOf(stereotype, skinParam),
    },
    paint: paintOf(entity, skinParam, styles),
    links: linkInfosOf(entity),
    fixCircleLabelOverlapping: fixCircleLabelOverlappingOf(skinParam),
    ...atomSeamsOf(skinParam, styles.styleTitle),
    hexagonPolygon: () => bibliotekon.getNode(entity)?.getPolygon() ?? null,
  };
}

/** @see EntityImageDescription.java:119-216 */
export function entityImageDescriptionOf(
  entity: Entity,
  skinParam: DescriptionImageSkinParam,
  portionShower: PortionShower,
  bibliotekon: HexagonBibliotekon,
): EntityImageDescription {
  return new EntityImageDescription(entityImageDescriptionParamsOf(entity, skinParam, portionShower, bibliotekon));
}
