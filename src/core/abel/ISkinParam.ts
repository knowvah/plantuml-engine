import type { Stereotype } from '../stereo/Stereotype.js';
import type { UStroke } from '../klimt/UStroke.js';
import type { Pragma } from '../skin/Pragma.js';
import type { HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import type { HColor } from './Colors.js';
import type { ISkinSimple } from '../style/ISkinSimple.js';
import type { HColorSet } from '../klimt/color/HColorSet.js';

/**
 * ADR-2 consumed-interface stubs for the style/skinparam seam
 * (`Entity` and `Bodier` reference these; the real classes are the
 * unported `style/` + `skin/` packages ADR-2 scopes out of SI1).
 * Each name below is declared with EXACTLY the member surface this
 * task's closure calls — implementers arrive with the future style
 * missions, which should move each symbol to its upstream-mirroring
 * home (`src/core/style/`, `src/core/klimt/font/`) and widen it there.
 * Journaled in SI1's decision journal (T5).
 */

/**
 * UFont — opaque stand-in for `klimt/font/UFont.java`. `Entity` only
 * pipes fonts from `ISkinParam#getFont` into `FontConfiguration.create`
 * (never calls a method on one) — same scope reduction as
 * `stereo/Stereotype.ts`'s `CircledFont` and its stated rationale.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/font/UFont.java
 */
export type UFont = object;

/**
 * StyleBuilder — opaque stand-in for `style/StyleBuilder.java`.
 * `Entity` stores the builder active at creation time and returns it
 * from `getCurrentStyleBuilder`; nothing in this closure calls into it.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleBuilder.java
 */
export type StyleBuilder = object;

/**
 * Style — consumed slice of `style/Style.java`: `Entity#getStateDescription`
 * reads only `getHorizontalAlignment()`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/Style.java
 */
export interface Style {
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/Style.java (getHorizontalAlignment) */
  getHorizontalAlignment(): HorizontalAlignment;
}

/**
 * FontParam — consumed slice of `klimt/font/FontParam.java` (an enum of
 * ~80 per-element font selectors). `Entity#getTitleFontParam` uses only
 * `STATE` and `PACKAGE` (timing adds `TIMING`, the empty package `PACKAGE_STEREOTYPE`); the full enum lands with the skinparam
 * missions.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/font/FontParam.java
 */
export const FontParam = {
  STATE: 'STATE',
  PACKAGE: 'PACKAGE',
  /** `FontParam.PACKAGE_STEREOTYPE` (FontParam.java:70): `EntityImageEmptyPackage`'s stereotype block. */
  PACKAGE_STEREOTYPE: 'PACKAGE_STEREOTYPE',
  /** `FontParam.TIMING` (FontParam.java:49): timing-engine-port's `Highlight#getCaption`. */
  TIMING: 'TIMING',
  /** The Problem Frames images' fonts (FontParam.java:134-141); `EntityImageDomain` reads the designed domain's. */
  DESIGNED_DOMAIN: 'DESIGNED_DOMAIN',
  DESIGNED_DOMAIN_STEREOTYPE: 'DESIGNED_DOMAIN_STEREOTYPE',
  MACHINE: 'MACHINE',
  MACHINE_STEREOTYPE: 'MACHINE_STEREOTYPE',
  REQUIREMENT_STEREOTYPE: 'REQUIREMENT_STEREOTYPE',
  /** `FontParam.CIRCLED_CHARACTER` (FontParam.java:57): the letter of a class's circle, whose size gives the radius. */
  CIRCLED_CHARACTER: 'CIRCLED_CHARACTER',
} as const;
export type FontParam = (typeof FontParam)[keyof typeof FontParam];

/** The Java's `FontParam... param`: at least one, as every body reads `param[0]` (SkinParam.java:461-575). */
export type FontParams = readonly [FontParam, ...FontParam[]];

/**
 * ISkinParam — consumed slice of `style/ISkinParam.java` (which
 * upstream extends `ISkinSimple`; the extension is deferred until a
 * consumer reaches the `ISkinSimple` surface through this seam —
 * `Entity` itself calls only the members below plus `getPragma`).
 * T10's `CucaDiagram#getSkinParam` returns one.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinParam.java
 */
export interface ISkinParam {
  /** Varargs `FontParam... param` preserved as a rest parameter.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinParam.java (getFontHtmlColor) */
  getFontHtmlColor(stereotype: Stereotype | undefined, ...param: FontParams): HColor;

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinParam.java (getFont) */
  getFont(stereotype: Stereotype | undefined, inGroup: boolean, ...fontParam: FontParams): UFont;

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinParam.java (getHyperlinkColor) */
  getHyperlinkColor(): HColor;

  /** The hyperlink underline stroke, `null` for no underline (SkinParam.java:1077-1081).
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinParam.java (useUnderlineForHyperlink) */
  useUnderlineForHyperlink(): UStroke | null;

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinParam.java (getTabSize) */
  getTabSize(): number;

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinParam.java (getCurrentStyleBuilder) */
  getCurrentStyleBuilder(): StyleBuilder;

  /** On `ISkinSimple` upstream; declared here directly, see the
   * interface doc comment.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinSimple.java (getPragma) */
  getPragma(): Pragma;

  /** Consumed-slice growth (SI1/T7): `BodierSimple#getBody`/
   * `BodierLikeClassOrObject#getBody` pass
   * `skinParam.getDefaultTextAlignment(HorizontalAlignment.LEFT)` to
   * `BodyFactory.create1`.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinParam.java:92 */
  getDefaultTextAlignment(defaultValue: HorizontalAlignment): HorizontalAlignment;

  /** Consumed-slice growth (SI1/T10): `CucaDiagram#showPortion` reads
   * `getSkinParam().strictUmlStyle()` before the per-portion fold.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinParam.java (strictUmlStyle) */
  strictUmlStyle(): boolean;

  /** Consumed-slice growth (SI1/T10): `TitledDiagram#getWarningOrError`
   * reads the raw `"widthwarning"` skinparam value. `string | null`
   * (not `undefined`) to stay identical to the `ISkinSimple.getValue`
   * this member shadows upstream (`MethodsOrFieldsAreaSkinParam`
   * extends both).
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinParam.java (getValue) */
  getValue(key: string): string | null;
}

/**
 * ISkinParamWithSimple — `ISkinParam` together with the upstream supertype
 * this slice defers (`public interface ISkinParam extends ISkinSimple`,
 * ISkinParam.java:69) plus `getIHtmlColorSet()` (ISkinSimple.java:63; the
 * port's `ISkinSimple.ts` predates the `HColorSet` class and omits it).
 * Declared as a derived interface rather than widening `ISkinParam` in place:
 * adding required members there breaks every existing `ISkinParam` double
 * (the `MethodsOrFieldsAreaSkinParam` precedent, MethodsOrFieldsAreaConfig.ts).
 * Consumed by `FtileBoxOld` (`getIHtmlColorSet`, AbstractFtile.java:80-82;
 * `sheet`, FtileBoxOld.java:171) and implemented by `SkinParamDelegator`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinParam.java:69
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinSimple.java:63
 */
export interface ISkinParamWithSimple extends ISkinParam, ISkinSimple {
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinSimple.java:63 */
  getIHtmlColorSet(): HColorSet;
}
