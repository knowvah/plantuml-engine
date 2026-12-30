/**
 * `SkinParam`: the one port of upstream's `skin/SkinParam.java` for a diagram with a source, which
 * `TitledDiagram#getSkinParam()` answers. Sixteen engines read it (#350); json, sequence and salt keep their
 * own slices. Description adds its symbol styles (`description-skin-param.ts`), and class extends description's
 * (`class-skin-param.ts`). A member an engine needs is added here, never in an engine's copy
 * (`tests/architecture/skin-param.test.ts`). `SkinParamFresh.ts` answers for a diagram no command can reach.
 *
 * `params` is filled from the preprocessor's skinparam map exactly as `setParam` fills it (every cleaned key, trimmed
 * value, SkinParam.java:225-232); `getValue` reads it through the same `cleanForKey` (java:345-360). The style builder
 * is the parse dispatch's, muted by every `skinparam`/`<style>` the parse executes (ssq D2, SkinParam.java:163-165).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java
 */
import { FontParam, type FontParams, type ISkinParamWithSimple } from '../abel/ISkinParam.js';
import { Colors, type ColorParamOfType } from '../abel/Colors.js';
import { chromeAtomOps } from '../annotations/blocks-creole.js';
import { UNTINTED_GLYPH_COLOR } from '../svek/image/EntityImageDescriptionEmoji.js';
import { LinkStyle } from '../decoration/LinkStyle.js';
import type { NestedDiagramRenderer } from '../EmbeddedDiagram.js';
import { HColorSet, type ParsedColor } from '../klimt/color/HColorSet.js';
import { HColors } from '../klimt/color/HColors.js';
import { DEFAULT_PRESERVE_ASPECT_RATIO } from '../klimt/document-shell.js';
import { DEFAULT_LINK_TARGET } from '../klimt/drawing/svg/svg-option.js';
import { addFontStyle } from '../klimt/creole/command/AddStyle.js';
import type { CreoleMode } from '../klimt/creole/CreoleMode.js';
import { CreoleParser } from '../klimt/creole/legacy/CreoleParser.js';
import { MONOSPACED } from '../klimt/creole/Parser.js';
import { lazyAtomOps } from '../klimt/creole/lazy-atom-ops.js';
import type { AtomOps } from '../klimt/creole/Sea.js';
import type { SheetBuilder } from '../klimt/creole/SheetBuilder.js';
import { FontPosition } from '../klimt/font/FontPosition.js';
import type { UFont } from '../klimt/font/UFont.js';
import { ClockwiseTopRightBottomLeft } from '../klimt/geom/ClockwiseTopRightBottomLeft.js';
import { horizontalAlignmentFromString, type HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import { Rankdir } from '../klimt/geom/Rankdir.js';
import { LineBreakStrategy } from '../klimt/LineBreakStrategy.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { FontStyle, type FontConfiguration } from '../klimt/shape/UText.js';
import type { Sprite } from '../klimt/sprite/Sprite.js';
import { UStroke } from '../klimt/UStroke.js';
import { lengthAdjustOfName } from '../skinparam-key-handlers-table-c.js';
import type { RootLengthAdjust } from '../svg.js';
import { getNestedDiagramRenderer } from '../nested-diagram-registry.js';
import { NullPointerException } from '../real/AbstractReal.js';
import { COLOR_PARAM_BACKGROUND, skinParamHtmlColor } from '../svek/rose-html-color.js';
import type { ColorParam } from './ColorParam.js';
import { Pragma } from './Pragma.js';
import { fontColorOf, fontOf, fontSizeOf, rootFont } from './SkinParamFont.js';
import type { OptionStore } from './SkinParamFresh.js';
import { getSprite, type SpriteRegistry } from '../sprite-registry.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../stereo/StereotypeDecoration.js';
import { trin } from '../string-utils-trim.js';
import { cleanForKeySlow, type SkinParam as StyleSkinParam } from '../style/mindmap-style-builder.js';
import type { StyleBuilder } from '../style/StyleBuilder.js';
import { StyleQueries } from '../style/StyleQueries.js';
import type { HColor } from '../style/Value.js';
import { guillemetFromDescription, type GuillemetPair } from '../text/Guillemet.js';
import type { OptionKey } from '../tim/EaterOption.js';
import { documentBackground } from '../klimt/color/background-relative-color.js';

/** `getAsInt("classAttributeIconSize", 10)`. @see SkinParam.java:583-585 */
export const CLASS_ATTRIBUTE_ICON_SIZE_DEFAULT = 10;

/** `getDpi`'s default. @see SkinParam.java:671 */
const DEFAULT_DPI = 96;
/** `getTabSize`'s default. @see SkinParam.java:1117 */
const DEFAULT_TAB_SIZE = 8;
/** @see SkinParam.java:129 (`DIGITS`) */
const DIGITS = /^\d+$/;
/** @see SkinParam.java:131 (`INT_OR_DECIMAL`) */
const INT_OR_DECIMAL = /^\d+(\.\d+)?$/;
/** `getThickness`'s plain-number test. @see SkinParam.java:137-139 */
const THICKNESS = /^[0-9.]+$/;

/** No renderer registered (a unit test): the `EmbeddedDiagram` catch turns the throw into its fallback block. */
function nestedRenderer(): NestedDiagramRenderer {
  return (
    getNestedDiagramRenderer() ?? {
      render(): TextBlock {
        throw new Error('SkinParam: no nested-diagram renderer is registered');
      },
    }
  );
}

/**
 * The font part of {@link SkinParam.sheet}'s key: the fields `FontConfiguration#equals` compares. `tabSize` is not on
 * the port's interface. An unset underline is the default stroke, and `null` is none.
 * @see FontConfiguration.java:184-192
 */
function fontKey(fc: FontConfiguration): readonly unknown[] {
  const underline = fc.hyperlinkUnderlineStroke;
  return [
    ...[fc.family, fc.size, fc.fontFace, [...fc.styles].sort(), fc.color, fc.extendedColor, fc.hyperlinkColor],
    underline === null ? null : (underline ?? UStroke.simple()).toString(),
    fc.fontPosition ?? FontPosition.NORMAL,
  ];
}

/** What {@link SkinParam} is built from. */
export interface SkinParamSource {
  /** The style half of `SkinParam`, muted as the parse dispatches each skinparam/`<style>`. */
  readonly style: StyleSkinParam;
  /** The preprocessor's skinparam map (key as written, value untrimmed). */
  readonly skinparam: ReadonlyMap<string, string>;
  readonly sprites: SpriteRegistry;
  // Code review: the factories of the thirteen engines, regex and listsprite do not pass the preprocessing options
  // (TitledDiagram.java:106-107 does). Revisit if one of them starts reading `skinParam.options()`.
  /** The preprocessing artifact's option map (`SkinParam.create(..., option)`). */
  readonly options?: ReadonlyMap<string, string> | undefined;
  // Code review: every production caller passes Pragma.createEmpty(), which is also the default. Revisit if no caller
  // ever needs to share a Pragma with its SkinParam.
  /** The diagram's own pragma; absent, an empty one (`SkinParam.create(..., Pragma.createEmpty(), ...)`). */
  readonly pragma?: Pragma;
}

/** @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java */
export class SkinParam implements ISkinParamWithSimple {
  /** @see SkinParam.java:203 */
  private readonly params = new Map<string, string>();
  private readonly cache = new Map<string, CreoleParser>();
  private readonly style: StyleSkinParam;
  private readonly sprites: SpriteRegistry;
  private readonly pragma: Pragma;
  private readonly option: OptionStore;
  /** @see SkinParam.java:206 */
  private rankdir: Rankdir = Rankdir.TOP_TO_BOTTOM;
  /** @see SkinParam.java:1292 */
  private paramSameClassWidth = 0;
  /** Port-only (ADR-9): the creole atom capability the leaf images share, over the root style's font. */
  readonly atomOps: AtomOps;

  constructor(source: SkinParamSource) {
    this.style = source.style;
    this.sprites = source.sprites;
    this.pragma = source.pragma ?? Pragma.createEmpty();
    const values = source.options ?? new Map<string, string>();
    this.option = { getValue: (key: OptionKey) => values.get(key) ?? null };
    for (const [key, value] of source.skinparam) this.setParam(key, value);
    this.atomOps = lazyAtomOps(() =>
      chromeAtomOps(source.sprites, rootFont(this.getCurrentStyleBuilder()), undefined, UNTINTED_GLYPH_COLOR),
    );
  }

  /** The `params` half of `setParam`. @see SkinParam.java:225-232 */
  private setParam(key: string, value: string): void {
    for (const key2 of cleanForKeySlow(key)) this.params.set(key2, trin(value));
  }

  /** @see SkinParam.java:1337-1340 */
  options(): OptionStore {
    return this.option;
  }

  /** @see SkinParam.java:154-160 */
  getCurrentStyleBuilder(): StyleBuilder {
    return this.style.getCurrentStyleBuilder();
  }

  /** @see SkinParam.java:1071-1074 */
  getIHtmlColorSet(): HColorSet {
    return HColorSet.instance();
  }

  /** @see SkinParam.java:345-360 */
  getValue(key: string): string | null {
    for (const key2 of cleanForKeySlow(key)) {
      const result = this.params.get(key2);
      if (result !== undefined) return result;
    }
    return null;
  }

  /** `expected.equalsIgnoreCase(getValue(key))`; `expected` is lower case. @see SkinParam.java:367-369 */
  private valueIs(key: string, expected: string): boolean {
    return this.getValue(key)?.toLowerCase() === expected;
  }

  /** @see SkinParam.java:371-373 */
  private isTrue(key: string): boolean {
    return this.valueIs(key, 'true');
  }

  // Code review: getHtmlColor always answers null and is not a port of SkinParam#getHtmlColor. Revisit if any engine on
  // this class reads a ColorParam through SkinParamUtils/Rose.
  getHtmlColor(_param: ColorParam, _stereotype: Stereotype | undefined, _clickable: boolean): ParsedColor | null {
    return null;
  }

  /** @see SkinParam.java:220-223 */
  values(): ReadonlyMap<string, string> {
    return this.params;
  }

  /** @see SkinParam.java:210-213 */
  copyAllFrom(other: ReadonlyMap<string, string>): void {
    for (const [key, value] of other) this.params.set(key, value);
  }

  // Code review: getAsInt accepts digit strings beyond the int range (Infinity for 309+ digits), where Java's parseInt
  // throws NumberFormatException. Revisit if untrusted skinparam text reaches nodesep/ranksep/dpi.
  /** @see SkinParam.java:1186-1192 */
  private getAsInt(key: string, defaultValue: number): number {
    const value = this.getValue(key);
    return value !== null && DIGITS.test(value) ? Number.parseInt(value, 10) : defaultValue;
  }

  /** @see SkinParam.java:669-676 */
  getDpi(): number {
    const dpi = this.getAsInt('dpi', DEFAULT_DPI);
    return dpi <= 0 ? DEFAULT_DPI : dpi;
  }

  /** @see SkinParam.java:1115-1118 */
  getTabSize(): number {
    return this.getAsInt('tabsize', DEFAULT_TAB_SIZE);
  }

  /** @see SkinParam.java:1110-1113 */
  getMonospacedFamily(): string {
    return this.getValue('defaultMonospacedFontName') ?? MONOSPACED;
  }

  /** `getAsDouble("padding")`. @see SkinParam.java:1166-1184 */
  getPadding(): ClockwiseTopRightBottomLeft {
    const value = this.getValue('padding');
    if (value !== null && INT_OR_DECIMAL.test(value)) return ClockwiseTopRightBottomLeft.same(Number.parseFloat(value));
    return ClockwiseTopRightBottomLeft.same(0);
  }

  // Code review: a guillemet token has no length limit, as upstream, and is written once per stereotype. Revisit if
  // untrusted diagram source is rendered server-side and an output-size limit is needed.
  /** @see SkinParam.java:1089-1093 */
  guillemet(): GuillemetPair {
    return guillemetFromDescription(this.getValue('guillemet'));
  }

  /** `sprites`, `addSprite`'s target. @see SkinParam.java:819 */
  getSprites(): SpriteRegistry {
    return this.sprites;
  }

  /** @see SkinParam.java:830-837 */
  getSprite(name: string): Sprite | null {
    return getSprite(this.sprites, name) ?? null;
  }

  /** `md5map`: embedded diagrams resolve through the nested renderer in this port. @see SkinParam.java:1347-1350 */
  getFromMd5(_md5: string): string | null {
    return null;
  }

  /** `svgCharSizes`: no command fills it. @see SkinParam.java:1269-1275 */
  transformStringForSizeHack(s: string): string {
    return s;
  }

  /** @see SkinParam.java:1332-1335 */
  getPragma(): Pragma {
    return this.pragma;
  }

  // Code review: the cached CreoleParser holds one Sheet per Display, so table positions freeze on the first
  // StringBounder. Revisit if one parsed AST is laid out again with another measurer.
  /**
   * The three-argument overload passes the italic copy as the stereotype font; the four-argument one caches by its
   * arguments (`SkinParamFresh.ts#sheet`). The parser it keeps holds one `Sheet` per `Display`
   * (`CreoleParser.java:129-139`), so a wire `print`'s table freezes its positions on the bounder that
   * measures it first, and drawing reuses them.
   * @see SkinParam.java:1304-1323
   */
  sheet(
    fontConfiguration: FontConfiguration,
    horizontalAlignment: HorizontalAlignment,
    creoleMode: CreoleMode,
    stereo?: FontConfiguration,
  ): SheetBuilder {
    const stereotype = stereo ?? addFontStyle(fontConfiguration, FontStyle.ITALIC);
    const key = JSON.stringify([horizontalAlignment, creoleMode, fontKey(fontConfiguration), fontKey(stereotype)]);
    let result = this.cache.get(key);
    if (result === undefined) {
      const atomOps = chromeAtomOps(this.sprites, fontConfiguration, undefined, UNTINTED_GLYPH_COLOR);
      result = new CreoleParser(
        fontConfiguration,
        horizontalAlignment,
        this,
        { creoleMode, stereotype },
        { atomOps, renderer: nestedRenderer() },
      );
      this.cache.set(key, result);
    }
    return result;
  }

  /** @see SkinParam.java:503-525 */
  getFontHtmlColor(stereotype: Stereotype | undefined, ...param: FontParams): HColor {
    return this.getIHtmlColorSet().getColorOrWhite(fontColorOf(this, stereotype, param));
  }

  /** @see SkinParam.java:565-574 */
  getFont(stereotype: Stereotype | undefined, inPackageTitle: boolean, ...fontParam: FontParams): UFont {
    return fontOf(this, stereotype, inPackageTitle, fontParam);
  }

  /** `getHtmlColor(ColorParam.hyperlink, null, false)`, else blue. @see SkinParam.java:324-331 */
  getHyperlinkColor(): HColor {
    const value = this.getValue('hyperlinkcolor');
    return value === null ? HColors.BLUE : this.getIHtmlColorSet().getColorOrWhite(value);
  }

  /** `null` without a `pathHoverColor`. @see SkinParam.java:1158-1164 */
  hoverPathColor(): HColor | null {
    const value = this.getValue('pathhovercolor');
    return value === null ? null : this.getIHtmlColorSet().getColorOrWhite(value);
  }

  /** @see SkinParam.java:1101-1103 */
  getSvgLinkTarget(): string {
    return this.getValue('svglinktarget') ?? DEFAULT_LINK_TARGET;
  }

  /** @see SkinParam.java:1106-1108 */
  getPreserveAspectRatio(): string {
    return this.getValue('preserveaspectratio') ?? DEFAULT_PRESERVE_ASPECT_RATIO;
  }

  /** `null`, no underline, for `hyperlinkUnderline false`. @see SkinParam.java:1076-1081 */
  useUnderlineForHyperlink(): UStroke | null {
    return this.valueIs('hyperlinkunderline', 'false') ? null : UStroke.simple();
  }

  /** @see SkinParam.java:750-758 */
  getDefaultTextAlignment(defaultValue: HorizontalAlignment): HorizontalAlignment {
    return horizontalAlignmentFromString(this.getValue('defaulttextalignment')) ?? defaultValue;
  }

  /** `getAsInt("classAttributeIconSize", 10)`. @see SkinParam.java:583-585 */
  classAttributeIconSize(): number {
    return this.getAsInt('classAttributeIconSize', CLASS_ATTRIBUTE_ICON_SIZE_DEFAULT);
  }

  /** An explicit `circledCharacterRadius`, else a third of the letter's font size (an `int` division) plus 6.
   *  @see SkinParam.java:577-580 */
  getCircledCharacterRadius(): number {
    const value = this.getAsInt('circledCharacterRadius', -1);
    return value === -1 ? Math.trunc(fontSizeOf(this, undefined, [FontParam.CIRCLED_CHARACTER]) / 3) + 6 : value;
  }

  /** `wrapmessagewidth`, then `maxmessagesize`. @see SkinParam.java:991-998 */
  maxMessageSize(): LineBreakStrategy {
    return new LineBreakStrategy(this.getValue('wrapmessagewidth') ?? this.getValue('maxmessagesize'));
  }

  /**
   * `getHtmlColor(ColorParam.background, null, false)` (`transparent`/`none` transparent, any other value through
   * `getColorOrWhite`), else the `{root, document}` style's `BackGroundColor`.
   * @see SkinParam.java:333-341, 390-415
   */
  getBackgroundColor(): HColor {
    const fromParam = skinParamHtmlColor(this, COLOR_PARAM_BACKGROUND);
    // `automatic` and `?light:dark` as `TitledDiagram#calculateBackColor` resolves them: nothing lies behind.
    if (fromParam !== null) return documentBackground(fromParam);
    const style = this.getCurrentStyleBuilder().getMergedStyle(StyleQueries.DOCUMENT);
    if (style === undefined) throw new NullPointerException('no document style');
    return style.value('BackGroundColor').asColor(this.getIHtmlColorSet());
  }

  /**
   * `getThickness(param, null)`: `<param>thickness` as a plain stroke, else a non-normal `<param>style`'s stroke,
   * else `null`. @see SkinParam.java:940-989
   */
  getThickness(param: string): UStroke | null {
    // Code review: getThickness accepts "." and Number('.') yields NaN, where Java's Double.parseDouble throws.
    // Revisit if a fixture or user input sets a thickness skinparam to a bare dot.
    const value = this.getValue(`${param}thickness`);
    if (value !== null && THICKNESS.test(value)) return LinkStyle.NORMAL().goThickness(Number(value)).getStroke3();
    const styleValue = this.getValue(`${param}style`);
    const style = styleValue === null ? undefined : LinkStyle.fromString2(styleValue);
    if (style !== undefined && style !== null && !style.isNormal()) return style.getStroke3();
    return null;
  }

  // Code review: dpi/nodesep/ranksep are uncapped digit strings, as upstream. Revisit if untrusted diagram source is
  // rendered server-side and a layout-size or time limit is needed.
  /** `getAsInt("nodesep", 0)`: 0 means unset. @see SkinParam.java:881-885 */
  getNodesep(): number {
    return this.getAsInt('nodesep', 0);
  }

  /** `getAsInt("ranksep", 0)`: 0 means unset. @see SkinParam.java:887-891 */
  getRanksep(): number {
    return this.getAsInt('ranksep', 0);
  }

  /** `linetype`: `polyline` or `ortho`, else the default splines. @see SkinParam.java:678-688 */
  getDotSplines(): 'polyline' | 'ortho' | undefined {
    const value = this.getValue('linetype')?.toLowerCase();
    return value === 'polyline' || value === 'ortho' ? value : undefined;
  }

  /** @see SkinParam.java:1200-1202 */
  displayGenericWithOldFashion(): boolean {
    return this.valueIs('genericDisplay', 'old');
  }

  /** The `spotchar<<label>>` skinparam's first character, `''` for Java's `(char) 0`. @see SkinParam.java:418-426 */
  getCircledCharacter(stereotype: Stereotype): string {
    const value2 = this.getValue(`spotchar${stereotype.getLabel(GUILLEMET_DOUBLE_COMPARATOR)}`);
    return value2 !== null && value2.length > 0 ? value2.charAt(0) : '';
  }

  /** @see SkinParam.java:1006-1009 */
  strictUmlStyle(): boolean {
    return this.valueIs('style', 'strictuml');
  }

  /** @see SkinParam.java:877-879 */
  swimlanes(): boolean {
    return this.isTrue('swimlane') || this.isTrue('swimlanes');
  }

  /** `undefined` is `LengthAdjust.defaultValue()`, SPACING. @see SkinParam.java:1277-1290 */
  getlengthAdjust(): RootLengthAdjust | undefined {
    const value = this.getValue('lengthAdjust');
    return value === null ? undefined : lengthAdjustOfName(value);
  }

  /** The exporter reads it beside `getlengthAdjust()` (TextBlockExporter.java:420). @see SkinParam.java:1215-1218 */
  svgDimensionStyle(): boolean {
    return !this.valueIs('svgdimensionstyle', 'false');
  }

  /** `key<<stereo>>`, the stereotyped form of a key. */
  private getStereotypedValue(key: string, stereotype: Stereotype): string | null {
    return this.getValue(`${key}${String(stereotype.getLabel(GUILLEMET_DOUBLE_COMPARATOR) ?? null)}`);
  }

  /** @see SkinParam.java:429-442 */
  getColors(param: ColorParamOfType, stereotype: Stereotype | undefined): Colors {
    const key = `${param.name}color`;
    const own = stereotype === undefined ? null : this.getStereotypedValue(key, stereotype);
    const value = own ?? this.getValue(key);
    return value === null ? Colors.empty() : Colors.parse(value, this.getIHtmlColorSet(), param.colorType);
  }

  /** @see SkinParam.java:782-801 */
  shadowing(stereotype: Stereotype | undefined): boolean {
    const own = stereotype === undefined ? null : this.getStereotypedValue('shadowing', stereotype);
    if (own !== null) return own.toLowerCase() === 'true';
    const value = this.getValue('shadowing')?.toLowerCase();
    if (value === 'false') return false;
    return value === 'true' || !this.strictUmlStyle();
  }

  /** @see SkinParam.java:804-817 */
  shadowingForNote(stereotype: Stereotype | undefined): boolean {
    const own = stereotype === undefined ? null : this.getStereotypedValue('noteshadowing', stereotype);
    const value = own ?? this.getValue('noteshadowing');
    return value === null ? this.shadowing(stereotype) : value.toLowerCase() === 'true';
  }

  /** `activityshape`, overridden by `activityshape<<stereo>>`. @see SkinParam.java:1050-1067 */
  useOctagonForActivity(stereotype: Stereotype | undefined): boolean {
    let value = this.getValue('activityshape');
    if (stereotype !== undefined) {
      const value2 = this.getStereotypedValue('activityshape', stereotype);
      if (value2 !== null) value = value2;
    }
    if (value?.toLowerCase() === 'roundedbox') return false;
    return value?.toLowerCase() === 'octagon';
  }

  /** `isTrue("sameclasswidth")`. @see SkinParam.java:1037-1039 */
  sameClassWidth(): boolean {
    return this.isTrue('sameclasswidth');
  }

  /** @see SkinParam.java:1294-1297 */
  setParamSameClassWidth(width: number): void {
    this.paramSameClassWidth = width;
  }

  /** @see SkinParam.java:1300-1302 */
  getParamSameClassWidth(): number {
    return this.paramSameClassWidth;
  }

  /** @see SkinParam.java:1041-1044 */
  getRankdir(): Rankdir {
    return this.rankdir;
  }

  /** @see SkinParam.java:1046-1048 */
  setRankdir(rankdir: Rankdir): void {
    this.rankdir = rankdir;
  }
}
