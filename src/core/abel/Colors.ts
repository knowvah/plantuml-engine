import { ColorType, getType } from './ColorType.js';
import type { HColorSet } from '../klimt/color/HColorSet.js';
import { LinkStyle } from '../decoration/LinkStyle.js';
import type { UStroke } from '../klimt/UStroke.js';
import type { PName } from '../style/PName.js';
import type { Style } from '../style/Style.js';
import type { ColorParam } from '../skin/ColorParam.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import type { HColorSet as StyleHColorSet } from '../style/Value.js';

/** The one member of `Style` that `applyStyle` and `getColor(Style, …)` read. */
type ColorsStyle = Pick<Style, 'value'>;

/** A `ColorParam` with the slot it colours (`getColorType()`, never null for the ones these members take). */
export interface ColorParamOfType extends ColorParam {
  readonly colorType: ColorType;
}

/** The two `ISkinParam` members `applyStereotypeForNote` reads. */
export interface NoteColorsSkinParam {
  getColors(param: ColorParamOfType, stereotype: Stereotype): Colors;
  shadowingForNote(stereotype: Stereotype): boolean;
}

/**
 * HColor — opaque stand-in for `klimt/color/HColor.java`. Everything in
 * this task's closure only STORES and RETURNS colors (never calls a
 * method on one), so an opaque object type is the exact consumed
 * surface. Callers today may pass this port's `ResolvedColor`
 * (`klimt/color/HColorSet.ts`) or any richer color object; the real
 * `HColor` class hierarchy (gradients, transparency, dark-mode pairs)
 * is future missions' work.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/HColor.java
 */
export type HColor = object;

/**
 * Colors — an element's resolved per-slot color map plus optional line
 * style and shadowing override (`klimt/color/Colors.java`, 246 ln).
 *
 * SI1/T5 consumed-slice LOCAL port. Upstream home is `klimt/color/` —
 * move there when the full class lands. Ported: the zero-unported-dep
 * slice (`empty`, `isEmpty`, `copy`, `mergeWith`, `getColor` both
 * overloads, `add(ColorType,HColor)`, `addLegacyStroke`, `muteStroke`,
 * `getLineStyle`, `getShadowing`, `toString`). Omitted, each blocked on
 * unported machinery (journaled; revisit when the blockers land):
 *  - `mute(ISkinParam)`, `applyStroke(UGraphic,...)` — the
 *    skinparam/UGraphic application layer (ADR-2's rejected
 *    whole-package skin/ port)
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:55
 */
export class Colors {
  /** `EnumMap<ColorType, HColor>` → insertion-ordered `Map`.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:56 */
  private readonly map = new Map<ColorType, HColor | undefined>();

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:57 */
  private lineStyle: LinkStyle | undefined = undefined;

  /** `Boolean shadowing` (three-state: null / true / false).
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:58 */
  private shadowing: boolean | undefined = undefined;

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:92-93 */
  private constructor() {}

  /** Upstream is `map.toString() + " " + lineStyle`. `HColor` is an
   * opaque stub here (no `toString` contract), so values print via
   * `JSON.stringify` — diagnostic-only output, adaptation documented.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:60-63 */
  toString(): string {
    const entries = [...this.map.entries()].map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ');
    return `{${entries}} ${String(this.lineStyle)}`;
  }

  /**
   * `Colors(String data, HColorSet set, ColorType mainType)` as a static
   * factory (the TS class keeps its private empty constructor). Throws
   * `NoSuchColorException` from `set.getColor` exactly where upstream does;
   * `StringTokenizer(data, ";")` yields no empty tokens.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:95-124
   */
  static parse(data: string, set: Pick<HColorSet, 'getColor' | 'getColorOrNull'>, mainType: ColorType): Colors {
    const result = new Colors();
    data = data.toLowerCase().replaceAll('#', '');

    for (const s of data.split(';')) {
      if (s === '') continue;
      const x = s.indexOf(':');
      if (x === -1) {
        if (!s.includes('.')) result.map.set(mainType, set.getColor(s));
      } else {
        const name = s.substring(0, x);
        const value = s.substring(x + 1);
        if (name.toLowerCase() === 'shadowing') result.shadowing = value.toLowerCase() === 'true';
        else result.map.set(getType(name), set.getColorOrNull(value));
      }
    }
    if (data.includes('line.dashed')) result.lineStyle = LinkStyle.DASHED();
    else if (data.includes('line.dotted')) result.lineStyle = LinkStyle.DOTTED();
    else if (data.includes('line.bold')) result.lineStyle = LinkStyle.BOLD();
    return result;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:65-67 */
  static empty(): Colors {
    return new Colors();
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:69-71 */
  isEmpty(): boolean {
    return this.map.size === 0;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:73-78 */
  private copy(): Colors {
    const result = new Colors();
    for (const [k, v] of this.map) result.map.set(k, v);
    result.lineStyle = this.lineStyle;
    return result;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:80-89 */
  mergeWith(other: Colors | undefined): Colors {
    if (other === undefined) return this;

    const result = this.copy();
    for (const [k, v] of other.map) result.map.set(k, v);
    if (other.lineStyle !== undefined) result.lineStyle = other.lineStyle;
    return result;
  }

  /** Both upstream overloads: `getColor(key)` and `getColor(key1, key2)`
   * (first non-null wins).
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:126-136 */
  getColor(key1: ColorType, key2?: ColorType): HColor | undefined;
  getColor(style: ColorsStyle, name: PName, colorSet: StyleHColorSet): HColor;
  getColor(key1: ColorType | ColorsStyle, key2?: ColorType | PName, colorSet?: StyleHColorSet): HColor | undefined {
    if (typeof key1 !== 'string') return this.getColorOfStyle(key1, key2 as PName, colorSet as StyleHColorSet);
    const result = this.map.get(key1);
    if (result !== undefined) return result;
    if (key2 !== undefined) return this.map.get(key2 as ColorType);
    return undefined;
  }

  /** `add(ColorType, HColor)` — copy-on-write put; a null color is a
   * no-op returning `this`.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:145-152 */
  /**
   * `getColor(Style, PName, HColorSet)`: this BACK colour for `BackGroundColor`, this LINE colour for `LineColor`, else
   * the style's value. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:238-251
   */
  private getColorOfStyle(style: ColorsStyle, name: PName, colorSet: StyleHColorSet): HColor {
    if (name === 'BackGroundColor') {
      const color = this.map.get(ColorType.BACK);
      if (color !== undefined) return color;
    }
    if (name === 'LineColor') {
      const color = this.map.get(ColorType.LINE);
      if (color !== undefined) return color;
    }
    return style.value(name).asColor(colorSet);
  }

  /**
   * BACK from `BackGroundColor`, LINE and ARROW from `LineColor`, TEXT from `FontColor`. `Style#value` is never null
   * (an absent property is `ValueNull`, whose colour is black, ValueNull.java:87-89), so all three always land.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:221-236
   */
  applyStyle(style: ColorsStyle, colorSet: StyleHColorSet): Colors {
    const line = style.value('LineColor').asColor(colorSet);
    return this.add(ColorType.BACK, style.value('BackGroundColor').asColor(colorSet))
      .add(ColorType.LINE, line)
      .add(ColorType.ARROW, line)
      .add(ColorType.TEXT, style.value('FontColor').asColor(colorSet));
  }

  add(type: ColorType, color: HColor | undefined): Colors {
    if (color === undefined) return this;

    const result = this.copy();
    result.map.set(type, color);
    return result;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:163-165 */
  getLineStyle(): LinkStyle | undefined {
    return this.lineStyle;
  }

  /** stdd T3a: `Style#getStroke(Colors)` reads this first (`Style.java:322-328`).
   *  @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:138-143 */
  getSpecificLineStroke(): UStroke | undefined {
    if (this.lineStyle === undefined) return undefined;
    return this.lineStyle.getStroke3();
  }

  /** `addLegacyStroke(String)` — copy with `lineStyle` parsed via
   * `LinkStyle.fromString1(goUpperCase(s))`.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:171-176 */
  addLegacyStroke(s: string): Colors {
    const result = this.copy();
    result.lineStyle = LinkStyle.fromString1(s.toUpperCase());
    return result;
  }

  /**
   * The slot's own colour wins; else the stereotype's skinparam colours are laid over (`add(ColorType, Colors)`, which
   * never reads its type, java:154-161). @see Colors.java:188-197
   */
  private applyStereotype(stereotype: Stereotype, skinParam: NoteColorsSkinParam, param: ColorParamOfType): Colors {
    if (this.getColor(param.colorType) !== undefined) return this;
    return this.mergeWith(skinParam.getColors(param, stereotype));
  }

  /**
   * `skinparam noteBackgroundColor<<stereo>>` and its border, under the colours the command wrote. Mutates `this`'s
   * shadowing when no parameter applied, as upstream's does. @see Colors.java:199-208
   */
  applyStereotypeForNote(
    stereotype: Stereotype,
    skinParam: NoteColorsSkinParam,
    ...params: readonly ColorParamOfType[]
  ): Colors {
    const result = params.reduce<Colors>((c, param) => c.applyStereotype(stereotype, skinParam, param), this);
    result.shadowing = skinParam.shadowingForNote(stereotype);
    return result;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:210-212 */
  getShadowing(): boolean | undefined {
    return this.shadowing;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java:214-219 */
  muteStroke(stroke: UStroke): UStroke {
    if (this.lineStyle === undefined) return stroke;

    return this.lineStyle.muteStroke(stroke);
  }
}
