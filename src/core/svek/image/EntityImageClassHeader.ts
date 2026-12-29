/**
 * `EntityImageClassHeader` — the header of a class-like leaf: its circled character (or its stereotype's sprite), its
 * stereotype labels over its name, and the box of its generic parameters.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageClassHeader.java:74-280
 */
import type { Entity } from '../../abel/Entity.js';
import { EntityPortion } from '../../abel/EntityPortion.js';
import { FontParam } from '../../abel/ISkinParam.js';
import { LeafType } from '../../abel/LeafType.js';
import { makeAtomImageResolverFor } from '../../creole-atoms-image-resolver.js';
import type { PortionShower } from '../../cucadiagram/PortionShower.js';
import { HColorSimple } from '../../klimt/color/HColorSimple.js';
import { addFontStyle } from '../../klimt/creole/command/AddStyle.js';
import { CreoleMode } from '../../klimt/creole/CreoleMode.js';
import { Display } from '../../klimt/creole/Display.js';
import { bridgeFontConfiguration } from '../../klimt/font/FontConfigurationBridge.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import { UFont } from '../../klimt/font/UFont.js';
import { HorizontalAlignment } from '../../klimt/geom/HorizontalAlignment.js';
import { VerticalAlignment } from '../../klimt/geom/VerticalAlignment.js';
import type { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import { CircledCharacter } from '../../klimt/shape/CircledCharacter.js';
import type { TextBlock } from '../../klimt/shape/TextBlock.js';
import { TextBlockGeneric } from '../../klimt/shape/TextBlockGeneric.js';
import { TextBlockUtils } from '../../klimt/shape/TextBlockUtils.js';
import { FontStyle, type FontConfiguration } from '../../klimt/shape/UText.js';
import type { UGraphic } from '../../klimt/UGraphic.js';
import type { VisibilityModifier } from '../../skin/VisibilityModifier.js';
import { spriteDimsLookupFor } from '../../sprite-registry.js';
import type { Stereotype } from '../../stereo/Stereotype.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../../stereo/StereotypeDecoration.js';
import type { Style } from '../../style/Style.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import { HeaderLayout } from '../HeaderLayout.js';
import { roseHtmlColor } from '../rose-html-color.js';
import { ShapeType } from '../ShapeType.js';
import { AbstractEntityImage } from './AbstractEntityImage.js';
import { getStyleGeneric, getStyleHeader, getStyleSpot, getStyleStereotype } from './EntityImageClassHeaderStyle.js';
import { resolveStereotypeSprite, stereotypeSpriteBlock } from './EntityImageDescriptionDelegates.js';
import type { DescriptionImageSkinParam } from './entity-image-description-of.js';
import { styleColor } from './leaf-image-support.js';

/** The skin param a class header reads: the leaf images', the sprites of a stereotype, and the class settings. */
export type ClassImageSkinParam = DescriptionImageSkinParam & {
  /** @see SkinParam.java:1200-1202 */
  displayGenericWithOldFashion(): boolean;
  /** The first character, `''` for none. @see SkinParam.java:418-426 */
  getCircledCharacter(stereotype: Stereotype): string;
  /** @see SkinParam.java:577-580 */
  getCircledCharacterRadius(): number;
  /** @see SkinParam.java:583-585 */
  classAttributeIconSize(): number;
  /** @see SkinParam.java:1300-1302 */
  getParamSameClassWidth(): number;
};

/** `getCircledChar`'s switch. @see EntityImageClassHeader.java:230-262 */
const CIRCLED_CHARS: Partial<Readonly<Record<LeafType, string>>> = {
  [LeafType.ANNOTATION]: '@',
  [LeafType.ABSTRACT_CLASS]: 'A',
  [LeafType.CLASS]: 'C',
  [LeafType.INTERFACE]: 'I',
  [LeafType.ENUM]: 'E',
  [LeafType.ENTITY]: 'E',
  [LeafType.PROTOCOL]: 'P',
  [LeafType.STRUCT]: 'S',
  [LeafType.EXCEPTION]: 'X',
  [LeafType.METACLASS]: 'M',
  [LeafType.STEREOTYPE]: 'S',
  [LeafType.DATACLASS]: 'D',
  [LeafType.RECORD]: 'R',
};

/** `char circledChar = 0`: no character. */
const NO_CHARACTER = '';

/** The merged style of a query that always has one on a class diagram. */
function required(style: Style | undefined): Style {
  if (style === undefined) throw new Error('NullPointerException: no merged style for the class header');
  return style;
}

/** @see EntityImageClassHeader.java:74 */
export class EntityImageClassHeader extends AbstractEntityImage {
  private readonly headerLayout: HeaderLayout;
  private readonly classSkinParam: ClassImageSkinParam;

  /** @see EntityImageClassHeader.java:89-162 */
  constructor(entity: Entity, skinParam: ClassImageSkinParam, portionShower: PortionShower) {
    super(entity, skinParam);
    this.classSkinParam = skinParam;
    const displayGenericWithOldFashion = skinParam.displayGenericWithOldFashion();
    const generic = displayGenericWithOldFashion ? undefined : entity.getGeneric();

    const name = this.nameOf(entity, displayGenericWithOldFashion);
    const stereo = this.stereoOf(entity, portionShower);
    const genericBlock = generic === undefined ? undefined : this.genericOf(entity, generic);

    const circledCharacter = portionShower.showPortion(EntityPortion.CIRCLED_CHARACTER, entity)
      ? TextBlockUtils.withMargin(this.getCircledCharacter(entity), 4, 0, 5, 5)
      : undefined;

    this.headerLayout = new HeaderLayout(circledCharacter, stereo, name, genericBlock);
  }

  /** @see EntityImageClassHeader.java:77-80 */
  override getStyleQuery(): StyleQuery {
    return StyleQueries.CLASSDIAG_CLASS_HEADER;
  }

  /** @see EntityImageClassHeader.java:82-87 */
  private getStereotypeFontConfiguration(stereotype: Stereotype | undefined): FontConfiguration {
    const skinParam = this.getSkinParam();
    const styleStereo = required(getStyleStereotype(skinParam.getCurrentStyleBuilder(), stereotype));
    return bridgeFontConfiguration(styleStereo.getFontConfiguration(skinParam.getIHtmlColorSet()));
  }

  /** What `Display#create` renders with. */
  private contextOf(fontConfiguration: FontConfiguration) {
    const skinParam = this.getSkinParam();
    return { fontConfiguration, spriteContainer: skinParam, atomOps: skinParam.atomOps };
  }

  /** The name, with the entity's visibility icon before it. @see EntityImageClassHeader.java:92-125 */
  private nameOf(entity: Entity, displayGenericWithOldFashion: boolean): TextBlock {
    const skinParam = this.getSkinParam();
    const italic = entity.getLeafType() === LeafType.ABSTRACT_CLASS || entity.getLeafType() === LeafType.INTERFACE;
    const styleHeader = required(
      getStyleHeader(skinParam.getCurrentStyleBuilder(), entity.getStereotype(), entity.getStereostyles()),
    );

    // `FontConfiguration.create(skinParam, styleHeader, entity.getColors())` (FontConfiguration.java:213-224).
    let fontConfigurationName = bridgeFontConfiguration(
      styleHeader.getFontConfiguration(skinParam.getIHtmlColorSet(), entity.getColors()),
    );
    if (italic) fontConfigurationName = addFontStyle(fontConfigurationName, FontStyle.ITALIC);

    let display = entity.getDisplay();
    const generic = entity.getGeneric();
    if (displayGenericWithOldFashion && generic !== undefined) display = display.addGeneric(generic);

    const name = display.create8(
      this.contextOf(fontConfigurationName),
      HorizontalAlignment.CENTER,
      CreoleMode.FULL_BUT_UNDERSCORE,
      styleHeader.wrapWidth(),
    );
    const modifier = entity.getVisibilityModifier();
    if (modifier === undefined) return TextBlockUtils.withMargin(name, 3, 3, 0, 0);
    return TextBlockUtils.withMargin(
      TextBlockUtils.mergeLR(this.visibilityBlockOf(modifier), name, VerticalAlignment.CENTER),
      3,
      3,
      0,
      0,
    );
  }

  /** `uBlock`: the visibility icon of the entity. @see EntityImageClassHeader.java:114-120 */
  private visibilityBlockOf(modifier: VisibilityModifier): TextBlock {
    const skinParam = this.classSkinParam;
    const background = modifier.getBackground();
    // `rose.getHtmlColor(skinParam, null)` throws on a field modifier upstream; an entity's is a method one
    // (`CommandCreateClass.java`, `VisibilityModifier.getVisibilityModifier(s, false)`).
    if (background === null) throw new Error('NullPointerException: the visibility modifier has no background');
    const back = roseHtmlColor(skinParam, undefined, background);
    const fore = roseHtmlColor(skinParam, undefined, modifier.getForeground());
    return TextBlockUtils.withMargin(
      modifier.getUBlock(skinParam.classAttributeIconSize(), fore, back, false),
      0,
      0,
      4,
      0,
    );
  }

  /** The stereotype labels the diagram shows. @see EntityImageClassHeader.java:127-135 */
  private stereoOf(entity: Entity, portionShower: PortionShower): TextBlock | undefined {
    const stereotype = entity.getStereotype();
    const stereotypeLabels = portionShower.getVisibleStereotypeLabels(entity);
    if (stereotype?.getLabel(GUILLEMET_DOUBLE_COMPARATOR) === undefined) return undefined;
    if (stereotypeLabels === undefined || stereotypeLabels.length === 0) return undefined;
    const block = Display.create(stereotypeLabels).create(
      this.contextOf(this.getStereotypeFontConfiguration(stereotype)),
      HorizontalAlignment.CENTER,
    );
    // `withMargin(block, 1, 0)`: marginX 1, marginY 0 (TextBlockUtils.java:64-69).
    return TextBlockUtils.withMargin(block, 1, 1, 0, 0);
  }

  /** The generic parameters in their dashed box. @see EntityImageClassHeader.java:137-155 */
  private genericOf(entity: Entity, generic: string): TextBlock {
    const skinParam = this.getSkinParam();
    const stereotype = entity.getStereotype();
    const set = skinParam.getIHtmlColorSet();
    const styleGeneric = required(
      getStyleGeneric(skinParam.getCurrentStyleBuilder(), stereotype, entity.getStereostyles()),
    );

    const text = Display.getWithNewlines(skinParam.getPragma(), generic).create(
      this.contextOf(this.getStereotypeFontConfiguration(stereotype)),
      HorizontalAlignment.CENTER,
    );
    const classBackground = styleColor(styleGeneric, 'BackGroundColor', set);
    const classBorder = styleColor(styleGeneric, 'LineColor', set);

    // `withMargin(block, 1, 1)` twice: inside the box and around it.
    const boxed = new TextBlockGeneric(TextBlockUtils.withMargin(text, 1, 1, 1, 1), classBackground, classBorder);
    return TextBlockUtils.withMargin(boxed, 1, 1, 1, 1);
  }

  /** `stereotype.getSprite(skinParam)`. @see Stereotype.java:109-118 */
  private spriteOf(stereotype: Stereotype): TextBlock | undefined {
    const name = stereotype.getSpriteName();
    if (name === undefined) return undefined;
    const sprites = this.classSkinParam.getSprites();
    const ref = { name, scale: stereotype.getSpriteScale(), color: stereotype.getHtmlColor() };
    const sprite = resolveStereotypeSprite(ref, spriteDimsLookupFor(sprites));
    if (sprite === undefined) return undefined;
    const font = this.getStereotypeFontConfiguration(stereotype);
    return stereotypeSpriteBlock(sprite, makeAtomImageResolverFor(sprites)(font));
  }

  /** @see EntityImageClassHeader.java:164-196 */
  private getCircledCharacter(entity: Entity): TextBlock {
    const skinParam = this.classSkinParam;
    const stereotype = entity.getStereotype();
    const sprite = stereotype === undefined ? undefined : this.spriteOf(stereotype);
    if (sprite !== undefined) return sprite;

    // `SkinParamUtils.getFont(skinParam, FontParam.CIRCLED_CHARACTER, null)` (SkinParamUtils.java:57-59).
    const font = skinParam.getFont(undefined, false, FontParam.CIRCLED_CHARACTER);
    if (!(font instanceof UFont)) throw new Error('ClassCastException: the circled character font is not a UFont');
    const leafType = entity.getLeafType()!;
    const set = skinParam.getIHtmlColorSet();
    const style = required(getStyleSpot(skinParam.getCurrentStyleBuilder(), leafType));
    const spotBorder = styleColor(style, 'LineColor', set);
    const spotBackColor = styleColor(style, 'BackGroundColor', set);
    const fontColor = styleColor(style, 'FontColor', set);
    const radius = skinParam.getCircledCharacterRadius();

    if (stereotype !== undefined && stereotype.getCharacter() !== NO_CHARACTER) {
      const own = stereotype.getHtmlColor();
      const back = own === undefined ? spotBackColor : HColorSimple.create(own);
      return new CircledCharacter(stereotype.getCharacter(), radius, font, back, spotBorder, fontColor);
    }

    let circledChar = stereotype === undefined ? NO_CHARACTER : skinParam.getCircledCharacter(stereotype);
    if (circledChar === NO_CHARACTER) circledChar = this.getCircledChar(leafType);

    return new CircledCharacter(circledChar, radius, font, spotBackColor, spotBorder, fontColor);
  }

  /** @see EntityImageClassHeader.java:230-262 */
  private getCircledChar(leafType: LeafType): string {
    return CIRCLED_CHARS[leafType] ?? '?';
  }

  /** @see EntityImageClassHeader.java:264-267 */
  protected calculateDimensionSlow(stringBounder: StringBounder): XDimension2D {
    return this.headerLayout.getDimension(stringBounder);
  }

  /** `drawU(UGraphic)` throws; the class draws its header in the width it has. @see EntityImageClassHeader.java:269-275 */
  drawU(ug: UGraphic, width?: number, height?: number): void {
    if (width === undefined || height === undefined) throw new Error('UnsupportedOperationException');
    this.headerLayout.drawU(ug, width, height);
  }

  /** @see EntityImageClassHeader.java:277-279 */
  getShapeType(): ShapeType {
    return ShapeType.RECTANGLE;
  }
}
