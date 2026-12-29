/**
 * Helpers the legacy activity leaf images share: the merged style (`getMergedStyle` is nullable here, upstream
 * dereferences it), `Colors#getColor(Style, PName, HColorSet)`, the colour narrowing the klimt `Fore`/`Back`
 * need, and the `<g>` the start, end and branch images open.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:239-252
 */
import type { Colors } from '../../abel/Colors.js';
import { ColorType } from '../../abel/ColorType.js';
import type { Entity } from '../../abel/Entity.js';
import { FontConfiguration } from '../../abel/FontConfiguration.js';
import type { FontParam, ISkinParam } from '../../abel/ISkinParam.js';
import type { Stereotype } from '../../stereo/Stereotype.js';
import { Back } from '../../klimt/Back.js';
import { Fore } from '../../klimt/Fore.js';
import type { HColorOrPaint } from '../../klimt/color/ColorMapper.js';
import { HColorSimple } from '../../klimt/color/HColorSimple.js';
import type { UGraphic } from '../../klimt/UGraphic.js';
import { UGroup, UGroupType } from '../../klimt/shape/UGroup.js';
import type { HColorSet } from '../../klimt/color/HColorSet.js';
import type { PName } from '../../style/PName.js';
import type { Style } from '../../style/Style.js';
import type { StyleBuilder } from '../../style/StyleBuilder.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import { asDrawable, isBackgroundRelativeColor } from '../../klimt/color/background-relative-color.js';

/** A paintable colour: what `UGraphic#apply(HColor)` takes upstream. */
export type PaintColor = HColorOrPaint;

/** `getSkinParam().getCurrentStyleBuilder().getMergedStyle(getStyleQuery())`: upstream dereferences the result. */
export function mergedStyleOf(query: StyleQuery, builder: StyleBuilder): Style {
  const style = builder.getMergedStyle(query);
  if (style === undefined) throw new Error('NullPointerException: no style merged for the query');
  return style;
}

/** `ug.apply(HColor)`'s cast. A style colour is an `HColorSimple` or an `HColorGradient`. */
export function asPaintColor(color: object): PaintColor {
  return asDrawable(color);
}

/** A simple colour's value, `undefined` for a gradient and for a colour relative to its background. */
function simpleColorKey(color: HColorOrPaint): string | undefined {
  if (typeof color === 'string') return isBackgroundRelativeColor(color) ? undefined : color.toLowerCase();
  return color instanceof HColorSimple ? color.asString().toLowerCase() : undefined;
}

/**
 * `backcolor.equals(headerBackcolor)`, as the class, object, json and map images compare their two back colours. Only
 * `HColorSimple` overrides `equals` (`HColorSimple.java:84-89`): two simple colours are equal by value, and any other
 * colour (a gradient, `automatic`, `?light:dark`) is equal to itself alone, so two of them read off two styles differ
 * and the header is drawn. A background-relative colour is carried by its spelling here, which says nothing of
 * identity: `same` is the caller's knowledge that upstream compares one object with itself.
 * @see EntityImageClass.java:216, EntityImageMap.java:204, EntityImageJson.java:199
 */
export function hcolorEquals(a: HColorOrPaint, b: HColorOrPaint, same = false): boolean {
  if (same || (a === b && typeof a === 'object')) return true;
  const key = simpleColorKey(a);
  return key !== undefined && key === simpleColorKey(b);
}

/** `style.value(name).asColor(set)` as a paintable colour. */
export function styleColor(style: Style, name: PName, set: HColorSet): PaintColor {
  return asPaintColor(style.value(name).asColor(set));
}

/**
 * `Colors#getColor(Style, PName, HColorSet)`: the entity's own BACK/LINE colour wins over the style's.
 * @see Colors.java:239-252
 */
export function colorsGetColor(colors: Colors, style: Style, name: PName, set: HColorSet): PaintColor {
  if (name === 'BackGroundColor') {
    const color = colors.getColor(ColorType.BACK);
    if (color !== undefined) return asPaintColor(color);
  }
  if (name === 'LineColor') {
    const color = colors.getColor(ColorType.LINE);
    if (color !== undefined) return asPaintColor(color);
  }
  return styleColor(style, name, set);
}

/**
 * `HColor#isTransparent`: `HColorSimple` answers its alpha; `HColor`'s default, which `HColorGradient` keeps, is
 * `false`. @see HColor.java:137-139, HColorSimple.java:126
 */
export function isPaintColorTransparent(color: PaintColor): boolean {
  return typeof color === 'object' && 'isTransparent' in color && color.isTransparent();
}

/** `ug.apply(HColor)`. */
export function applyFore(ug: UGraphic, color: PaintColor): UGraphic {
  return ug.apply(new Fore(color));
}

/** `ug.apply(color.bg())`. */
export function applyBack(ug: UGraphic, color: PaintColor): UGraphic {
  return ug.apply(new Back(color));
}

/** The `startGroup`/`closeGroup` surface, duck-typed on concrete UGraphics (the `Cluster.ts` convention). */
interface UGraphicWithGroups extends UGraphic {
  startGroup(group: UGroup): void;
  closeGroup(): void;
}

function requireGroups(ug: UGraphic): UGraphicWithGroups {
  const candidate = ug as Partial<UGraphicWithGroups>;
  if (typeof candidate.startGroup !== 'function' || typeof candidate.closeGroup !== 'function')
    throw new Error('leaf images: ug does not support startGroup/closeGroup (see UGraphicSvg)');
  return ug as UGraphicWithGroups;
}

/**
 * The group of an entity image: `CLASS`, `ID` = `entity_<name>`, `DATA_ENTITY`, `DATA_UID`,
 * `DATA_QUALIFIED_NAME`, and `DATA_SOURCE_LINE` when `withLocation` (`new UGroup(getEntity().getLocation())`).
 * The branch image builds `new UGroup()`, with no location.
 * @see EntityImageCircleStart.java:68-76, EntityImageBranch.java:70-75
 */
export function entityGroup(entity: Entity, cssClass: string, withLocation: boolean): UGroup {
  const location = withLocation ? entity.getLocation() : undefined;
  const group = new UGroup(location === undefined ? undefined : { position: location.getPosition() });
  group.put(UGroupType.CLASS, cssClass);
  group.put(UGroupType.ID, `entity_${entity.getName()}`);
  group.put(UGroupType.DATA_ENTITY, entity.getName());
  group.put(UGroupType.DATA_UID, entity.getUid());
  group.put(UGroupType.DATA_QUALIFIED_NAME, entity.getQuark().getQualifiedName());
  return group;
}

/** `ug.startGroup(group); draw(ug); ug.closeGroup();` */
export function inGroup(ug: UGraphic, group: UGroup, draw: () => void): void {
  const grouped = requireGroups(ug);
  grouped.startGroup(group);
  draw();
  grouped.closeGroup();
}

/** `FontConfiguration.create(skinParam, fontParam, stereotype)`. @see FontConfiguration.java:202-206, SkinParamUtils.java:49-55 */
export function fontParamConfigurationOf(
  skinParam: ISkinParam,
  fontParam: FontParam,
  stereotype: Stereotype | undefined,
): FontConfiguration {
  return FontConfiguration.create(
    skinParam.getFont(stereotype, false, fontParam),
    skinParam.getFontHtmlColor(stereotype, fontParam),
    skinParam.getHyperlinkColor(),
    skinParam.useUnderlineForHyperlink(),
    skinParam.getTabSize(),
  );
}
