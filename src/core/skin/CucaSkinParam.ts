/**
 * `CucaSkinParam`: the slice of upstream's `skin/SkinParam.java` a `CucaDiagram` reaches through
 * `TitledDiagram#getSkinParam()`, from the parse (the `topurl` read) through the core svek driver (`SvekSkinParam`:
 * `GraphvizImageBuilder`, `DotStringFactory`, `SvekEdge`, the leaf images). State uses it as it is; description
 * adds its symbol styles (`description-skin-param.ts`), and class extends description's (`class-skin-param.ts`).
 *
 * `params` is filled from the preprocessor's skinparam map exactly as `setParam` fills it (every cleaned key, trimmed
 * value, SkinParam.java:225-232); `getValue` reads it through the same `cleanForKey` (java:345-360). The style builder
 * is the parse dispatch's, muted by every `skinparam`/`<style>` the parse executes (ssq D2, SkinParam.java:163-165).
 * `sheet` and `getSprite` keep `SkinParamFresh`'s behaviour, which the parse read before this slice (cms D2).
 *
 * Members no cuca engine has reached yet (`getFontHtmlColor`, `getFont`, `getHyperlinkColor`,
 * `useUnderlineForHyperlink`)
 * throw `unported:` rather than answer a guess.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java
 */
import type { FontParam, ISkinParamWithSimple, UFont } from '../abel/ISkinParam.js';
import { Colors, type ColorParamOfType, type HColor } from '../abel/Colors.js';
import { chromeAtomOps } from '../annotations/blocks-creole.js';
import { UNTINTED_GLYPH_COLOR } from '../svek/image/EntityImageDescriptionEmoji.js';
import { LinkStyle } from '../decoration/LinkStyle.js';
import type { NestedDiagramRenderer } from '../EmbeddedDiagram.js';
import { HColorSet, type ParsedColor } from '../klimt/color/HColorSet.js';
import { addFontStyle } from '../klimt/creole/command/AddStyle.js';
import type { CreoleMode } from '../klimt/creole/CreoleMode.js';
import { CreoleParser } from '../klimt/creole/legacy/CreoleParser.js';
import { MONOSPACED } from '../klimt/creole/Parser.js';
import type { AtomOps } from '../klimt/creole/Sea.js';
import type { SheetBuilder } from '../klimt/creole/SheetBuilder.js';
import { bridgeFontConfiguration } from '../klimt/font/FontConfigurationBridge.js';
import { ClockwiseTopRightBottomLeft } from '../klimt/geom/ClockwiseTopRightBottomLeft.js';
import { horizontalAlignmentFromString, type HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import { Rankdir } from '../klimt/geom/Rankdir.js';
import { LineBreakStrategy } from '../klimt/LineBreakStrategy.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { FontStyle, type FontConfiguration } from '../klimt/shape/UText.js';
import type { Sprite } from '../klimt/sprite/Sprite.js';
import type { UStroke } from '../klimt/UStroke.js';
import { getNestedDiagramRenderer } from '../nested-diagram-registry.js';
import { NullPointerException } from '../real/AbstractReal.js';
import { COLOR_PARAM_BACKGROUND, skinParamHtmlColor } from '../svek/rose-html-color.js';
import type { ColorParam } from './ColorParam.js';
import { Pragma } from './Pragma.js';
import type { OptionStore } from './SkinParamFresh.js';
import { getSprite, type SpriteRegistry } from '../sprite-registry.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../stereo/StereotypeDecoration.js';
import { trin } from '../string-utils-trim.js';
import { cleanForKeySlow, type SkinParam as StyleSkinParam } from '../style/mindmap-style-builder.js';
import type { StyleBuilder } from '../style/StyleBuilder.js';
import { StyleQueries } from '../style/StyleQueries.js';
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

function unported(member: string): never {
  throw new Error(`unported: SkinParam#${member} is not reached by a cuca engine yet`);
}

/** No renderer registered (a unit test): the `EmbeddedDiagram` catch turns the throw into its fallback block. */
function nestedRenderer(): NestedDiagramRenderer {
  return (
    getNestedDiagramRenderer() ?? {
      render(): TextBlock {
        throw new Error('CucaSkinParam: no nested-diagram renderer is registered');
      },
    }
  );
}

/** The `Arrays.asList(...)` cache key's font part (`SkinParamFresh.ts#fontKey`). */
function fontKey(fc: FontConfiguration): readonly unknown[] {
  return [fc.family, fc.size, fc.fontFace, [...fc.styles].sort(), fc.color, fc.hyperlinkColor];
}

/** What {@link CucaSkinParam} is built from. */
export interface CucaSkinParamSource {
  /** The style half of `SkinParam`, muted as the parse dispatches each skinparam/`<style>`. */
  readonly style: StyleSkinParam;
  /** The preprocessor's skinparam map (key as written, value untrimmed). */
  readonly skinparam: ReadonlyMap<string, string>;
  readonly sprites: SpriteRegistry;
  /** The preprocessing artifact's option map (`SkinParam.create(..., option)`). */
  readonly options?: ReadonlyMap<string, string> | undefined;
}

/** @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java */
export class CucaSkinParam implements ISkinParamWithSimple {
  /** @see SkinParam.java:203 */
  private readonly params = new Map<string, string>();
  private readonly cache = new Map<string, CreoleParser>();
  private readonly style: StyleSkinParam;
  private readonly sprites: SpriteRegistry;
  /** The `Pragma.createEmpty()` `SkinParam.create` receives. */
  private readonly pragma = Pragma.createEmpty();
  private readonly option: OptionStore;
  /** @see SkinParam.java:206 */
  private rankdir: Rankdir = Rankdir.TOP_TO_BOTTOM;
  /** @see SkinParam.java:1292 */
  private paramSameClassWidth = 0;
  /** Port-only (ADR-9): the creole atom capability the leaf images share, over the root style's font. */
  readonly atomOps: AtomOps;

  constructor(source: CucaSkinParamSource) {
    this.style = source.style;
    this.sprites = source.sprites;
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

  /** The parse read this as `SkinParamFresh`'s, which answers `null`; no reader reaches it with a value. */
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

  /** `svgCharSizes`: no cuca command fills it. @see SkinParam.java:1269-1275 */
  transformStringForSizeHack(s: string): string {
    return s;
  }

  /** @see SkinParam.java:1332-1335 */
  getPragma(): Pragma {
    return this.pragma;
  }

  /**
   * The three-argument overload passes the italic copy as the stereotype font; the four-argument one caches by its
   * arguments (`SkinParamFresh.ts#sheet`).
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
      result = new CreoleParser(
        fontConfiguration,
        horizontalAlignment,
        this,
        { creoleMode, stereotype },
        { atomOps: chromeAtomOps(this.sprites, fontConfiguration), renderer: nestedRenderer() },
      );
      this.cache.set(key, result);
    }
    return result;
  }

  // Code review: CucaSkinParam.useUnderlineForHyperlink/getFont/getFontHtmlColor/getHyperlinkColor throw unported,
  // while Entity#getFontConfigurationForTitle calls them. Revisit if a path starts resolving a group's title
  // font through Entity#getFontConfigurationForTitle.
  getFontHtmlColor(_stereotype: Stereotype | undefined, ..._param: FontParam[]): HColor {
    return unported('getFontHtmlColor');
  }

  getFont(_stereotype: Stereotype | undefined, _inGroup: boolean, ..._fontParam: FontParam[]): UFont {
    return unported('getFont');
  }

  getHyperlinkColor(): HColor {
    return unported('getHyperlinkColor');
  }

  useUnderlineForHyperlink(): UStroke {
    return unported('useUnderlineForHyperlink');
  }

  /** @see SkinParam.java:750-758 */
  getDefaultTextAlignment(defaultValue: HorizontalAlignment): HorizontalAlignment {
    return horizontalAlignmentFromString(this.getValue('defaulttextalignment')) ?? defaultValue;
  }

  /** `getAsInt("classAttributeIconSize", 10)`. @see SkinParam.java:583-585 */
  classAttributeIconSize(): number {
    return this.getAsInt('classAttributeIconSize', CLASS_ATTRIBUTE_ICON_SIZE_DEFAULT);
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

  /** `valueIs("style", "strictuml")`. @see SkinParam.java:367-369, 1006-1009 */
  strictUmlStyle(): boolean {
    return this.getValue('style')?.toLowerCase() === 'strictuml';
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
    return this.getValue('sameclasswidth')?.toLowerCase() === 'true';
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

/** PORT-ONLY (ADR-9): the shared `AtomOps`, built on first use (`activity-legacy-skin-param.ts#lazyAtomOps`). */
function lazyAtomOps(create: () => AtomOps): AtomOps {
  let atomOps: AtomOps | undefined;
  const get = (): AtomOps => (atomOps ??= create());
  return {
    isDrawable: (atom, stringBounder) => get().isDrawable?.(atom, stringBounder) ?? true,
    calculateDimension: (atom, stringBounder) => get().calculateDimension(atom, stringBounder),
    getStartingAltitude: (atom, stringBounder) => get().getStartingAltitude(atom, stringBounder),
    drawU: (atom, ug) => get().drawU(atom, ug),
  };
}

/** The root style's font, the base configuration the shared `AtomOps` resolves inline sprites against. */
function rootFont(styleBuilder: StyleBuilder): FontConfiguration {
  const root = styleBuilder.getMergedStyle(StyleQueries.ROOT);
  if (root === undefined) throw new Error('CucaSkinParam: the style builder has no root style');
  return bridgeFontConfiguration(root.getFontConfiguration(HColorSet.instance()));
}
