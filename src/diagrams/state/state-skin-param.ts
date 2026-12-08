/**
 * The state engine's `SkinParam`: the slice of upstream's `skin/SkinParam.java` a `StateDiagram` reaches through
 * `TitledDiagram#getSkinParam()`, from the parse (the `topurl` read, `state-entity-attributes.ts`) through the core
 * svek driver (`SvekSkinParam`: `GraphvizImageBuilder`, `DotStringFactory`, `SvekEdge`, the leaf images). A mirror of
 * `activity-legacy-skin-param.ts` (ssd T3): every engine carries its own slice.
 *
 * `params` is filled from the preprocessor's skinparam map exactly as `setParam` fills it (every cleaned key, trimmed
 * value, SkinParam.java:227-234); `getValue` reads it through the same `cleanForKey` (java:326-340). The style builder
 * is the parse dispatch's, muted by every `skinparam`/`<style>` the parse executes (ssq D2, SkinParam.java:164-167).
 * `sheet` and `getSprite` keep `SkinParamFresh`'s behaviour, which the parse read before this slice (cms D2).
 *
 * Members state has not reached yet (`getFontHtmlColor`, `getFont`, `getHyperlinkColor`, `useUnderlineForHyperlink`)
 * throw `unported:` rather than answer a guess.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java
 */
import { CLASS_ATTRIBUTE_ICON_SIZE_DEFAULT } from '../../core/edge-label-box.js';
import type { FontParam, ISkinParamWithSimple, UFont } from '../../core/abel/ISkinParam.js';
import type { HColor } from '../../core/abel/Colors.js';
import { chromeAtomOps } from '../../core/annotations/blocks-creole.js';
import { LinkStyle } from '../../core/decoration/LinkStyle.js';
import type { NestedDiagramRenderer } from '../../core/EmbeddedDiagram.js';
import { HColorSet, type ParsedColor } from '../../core/klimt/color/HColorSet.js';
import { addFontStyle } from '../../core/klimt/creole/command/AddStyle.js';
import type { CreoleMode } from '../../core/klimt/creole/CreoleMode.js';
import { CreoleParser } from '../../core/klimt/creole/legacy/CreoleParser.js';
import { MONOSPACED } from '../../core/klimt/creole/Parser.js';
import type { AtomOps } from '../../core/klimt/creole/Sea.js';
import type { SheetBuilder } from '../../core/klimt/creole/SheetBuilder.js';
import { bridgeFontConfiguration } from '../../core/klimt/font/FontConfigurationBridge.js';
import { ClockwiseTopRightBottomLeft } from '../../core/klimt/geom/ClockwiseTopRightBottomLeft.js';
import { horizontalAlignmentFromString, type HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import { Rankdir } from '../../core/klimt/geom/Rankdir.js';
import { LineBreakStrategy } from '../../core/klimt/LineBreakStrategy.js';
import type { TextBlock } from '../../core/klimt/shape/TextBlock.js';
import { FontStyle, type FontConfiguration } from '../../core/klimt/shape/UText.js';
import type { Sprite } from '../../core/klimt/sprite/Sprite.js';
import type { UStroke } from '../../core/klimt/UStroke.js';
import { getNestedDiagramRenderer } from '../../core/nested-diagram-registry.js';
import { NullPointerException } from '../../core/real/AbstractReal.js';
import { COLOR_PARAM_BACKGROUND, skinParamHtmlColor } from '../../core/svek/rose-html-color.js';
import type { ColorParam } from '../../core/skin/ColorParam.js';
import { Pragma } from '../../core/skin/Pragma.js';
import type { OptionStore } from '../../core/skin/SkinParamFresh.js';
import { getSprite, type SpriteRegistry } from '../../core/sprite-registry.js';
import type { Stereotype } from '../../core/stereo/Stereotype.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../../core/stereo/StereotypeDecoration.js';
import { trin } from '../../core/string-utils-trim.js';
import { cleanForKeySlow, type SkinParam as StyleSkinParam } from '../../core/style/mindmap-style-builder.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import { StyleQueries } from '../../core/style/StyleQueries.js';
import { GUILLEMET_DEFAULT, type GuillemetPair } from '../../core/text/Guillemet.js';
import type { OptionKey } from '../../core/tim/EaterOption.js';

/** `getDpi`'s default. @see SkinParam.java:651 */
const DEFAULT_DPI = 96;
/** `getTabSize`'s default. @see SkinParam.java:1097 */
const DEFAULT_TAB_SIZE = 8;
/** @see SkinParam.java:131 (`DIGITS`) */
const DIGITS = /^\d+$/;
/** @see SkinParam.java:133 (`INT_OR_DECIMAL`) */
const INT_OR_DECIMAL = /^\d+(\.\d+)?$/;
/** `getThickness`'s plain-number test. @see SkinParam.java:939 */
const THICKNESS = /^[0-9.]+$/;

function unported(member: string): never {
  throw new Error(`unported: SkinParam#${member} is not reached by the state engine yet`);
}

/** No renderer registered (a unit test): the `EmbeddedDiagram` catch turns the throw into its fallback block. */
function nestedRenderer(): NestedDiagramRenderer {
  return (
    getNestedDiagramRenderer() ?? {
      render(): TextBlock {
        throw new Error('state: no nested-diagram renderer is registered');
      },
    }
  );
}

/** The `Arrays.asList(...)` cache key's font part (`SkinParamFresh.ts#fontKey`). */
function fontKey(fc: FontConfiguration): readonly unknown[] {
  return [fc.family, fc.size, fc.fontFace, [...fc.styles].sort(), fc.color, fc.hyperlinkColor];
}

/** What {@link StateSkinParam} is built from. */
export interface StateSkinParamSource {
  /** The style half of `SkinParam`, muted as the parse dispatches each skinparam/`<style>`. */
  readonly style: StyleSkinParam;
  /** The preprocessor's skinparam map (key as written, value untrimmed). */
  readonly skinparam: ReadonlyMap<string, string>;
  readonly sprites: SpriteRegistry;
  /** The preprocessing artifact's option map (`SkinParam.create(..., option)`). */
  readonly options?: ReadonlyMap<string, string> | undefined;
}

/** @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java */
export class StateSkinParam implements ISkinParamWithSimple {
  /** @see SkinParam.java:205 */
  private readonly params = new Map<string, string>();
  private readonly cache = new Map<string, CreoleParser>();
  private readonly style: StyleSkinParam;
  private readonly sprites: SpriteRegistry;
  /** The `Pragma.createEmpty()` `SkinParam.create` receives. */
  private readonly pragma = Pragma.createEmpty();
  private readonly option: OptionStore;
  /** @see SkinParam.java:208 */
  private rankdir: Rankdir = Rankdir.TOP_TO_BOTTOM;
  /** Port-only (ADR-9): the creole atom capability the leaf images share, over the root style's font. */
  readonly atomOps: AtomOps;

  constructor(source: StateSkinParamSource) {
    this.style = source.style;
    this.sprites = source.sprites;
    const values = source.options ?? new Map<string, string>();
    this.option = { getValue: (key: OptionKey) => values.get(key) ?? null };
    for (const [key, value] of source.skinparam) this.setParam(key, value);
    this.atomOps = lazyAtomOps(() => chromeAtomOps(source.sprites, rootFont(this.getCurrentStyleBuilder())));
  }

  /** The `params` half of `setParam`. @see SkinParam.java:227-234 */
  private setParam(key: string, value: string): void {
    for (const key2 of cleanForKeySlow(key)) this.params.set(key2, trin(value));
  }

  /** @see SkinParam.java:1318-1320 */
  options(): OptionStore {
    return this.option;
  }

  /** @see SkinParam.java:156-162 */
  getCurrentStyleBuilder(): StyleBuilder {
    return this.style.getCurrentStyleBuilder();
  }

  /** @see SkinParam.java:1052-1054 */
  getIHtmlColorSet(): HColorSet {
    return HColorSet.instance();
  }

  /** @see SkinParam.java:326-340 */
  getValue(key: string): string | null {
    for (const key2 of cleanForKeySlow(key)) {
      const result = this.params.get(key2);
      if (result !== undefined) return result;
    }
    return null;
  }

  /** The parse read this as `SkinParamFresh`'s, which answers `null`; no state reader reaches it with a value. */
  getHtmlColor(_param: ColorParam, _stereotype: Stereotype | undefined, _clickable: boolean): ParsedColor | null {
    return null;
  }

  /** @see SkinParam.java:223-225 */
  values(): ReadonlyMap<string, string> {
    return this.params;
  }

  /** @see SkinParam.java:213-215 */
  copyAllFrom(other: ReadonlyMap<string, string>): void {
    for (const [key, value] of other) this.params.set(key, value);
  }

  // Code review: getAsInt accepts digit strings beyond the int range (Infinity for 309+ digits), where Java's parseInt
  // throws NumberFormatException. Revisit if untrusted skinparam text reaches nodesep/ranksep/dpi.
  /** @see SkinParam.java:1166-1172 */
  private getAsInt(key: string, defaultValue: number): number {
    const value = this.getValue(key);
    return value !== null && DIGITS.test(value) ? Number.parseInt(value, 10) : defaultValue;
  }

  /** @see SkinParam.java:650-656 */
  getDpi(): number {
    const dpi = this.getAsInt('dpi', DEFAULT_DPI);
    return dpi <= 0 ? DEFAULT_DPI : dpi;
  }

  /** @see SkinParam.java:1096-1098 */
  getTabSize(): number {
    return this.getAsInt('tabsize', DEFAULT_TAB_SIZE);
  }

  /** @see SkinParam.java:1091-1093 */
  getMonospacedFamily(): string {
    return this.getValue('defaultMonospacedFontName') ?? MONOSPACED;
  }

  /** `getAsDouble("padding")`. @see SkinParam.java:1147-1164 */
  getPadding(): ClockwiseTopRightBottomLeft {
    const value = this.getValue('padding');
    if (value !== null && INT_OR_DECIMAL.test(value)) return ClockwiseTopRightBottomLeft.same(Number.parseFloat(value));
    return ClockwiseTopRightBottomLeft.same(0);
  }

  /** Only the default pair is ported (`text/Guillemet.ts`). @see SkinParam.java:1070-1073 */
  guillemet(): GuillemetPair {
    return GUILLEMET_DEFAULT;
  }

  /** `sprites`, `addSprite`'s target. @see SkinParam.java:799 */
  getSprites(): SpriteRegistry {
    return this.sprites;
  }

  /** @see SkinParam.java:811-817 */
  getSprite(name: string): Sprite | null {
    return getSprite(this.sprites, name) ?? null;
  }

  /** `md5map`: embedded diagrams resolve through the nested renderer in this port. @see SkinParam.java:1328-1330 */
  getFromMd5(_md5: string): string | null {
    return null;
  }

  /** `svgCharSizes`: no state command fills it. @see SkinParam.java:1250-1255 */
  transformStringForSizeHack(s: string): string {
    return s;
  }

  /** @see SkinParam.java:1313-1315 */
  getPragma(): Pragma {
    return this.pragma;
  }

  /**
   * The three-argument overload passes the italic copy as the stereotype font; the four-argument one caches by its
   * arguments (`SkinParamFresh.ts#sheet`).
   * @see SkinParam.java:1285-1303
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

  // Code review: StateSkinParam.useUnderlineForHyperlink/getFont/getFontHtmlColor/getHyperlinkColor throw unported,
  // while Entity#getFontConfigurationForTitle calls them. Revisit if a state path starts resolving a group's title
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

  /** @see SkinParam.java:730-738 */
  getDefaultTextAlignment(defaultValue: HorizontalAlignment): HorizontalAlignment {
    return horizontalAlignmentFromString(this.getValue('defaulttextalignment')) ?? defaultValue;
  }

  /** `getAsInt("classAttributeIconSize", 10)`. @see SkinParam.java:583-585 */
  classAttributeIconSize(): number {
    return this.getAsInt('classAttributeIconSize', CLASS_ATTRIBUTE_ICON_SIZE_DEFAULT);
  }

  /** `wrapmessagewidth`, then `maxmessagesize`. @see SkinParam.java:970-976 */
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
    if (fromParam !== null) return fromParam;
    const style = this.getCurrentStyleBuilder().getMergedStyle(StyleQueries.DOCUMENT);
    if (style === undefined) throw new NullPointerException('no document style');
    return style.value('BackGroundColor').asColor(this.getIHtmlColorSet());
  }

  /**
   * `getThickness(param, null)`: `<param>thickness` as a plain stroke, else a non-normal `<param>style`'s stroke,
   * else `null`. @see SkinParam.java:933-967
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
  /** `getAsInt("nodesep", 0)`: 0 means unset. @see SkinParam.java:861-865 */
  getNodesep(): number {
    return this.getAsInt('nodesep', 0);
  }

  /** `getAsInt("ranksep", 0)`: 0 means unset. @see SkinParam.java:867-871 */
  getRanksep(): number {
    return this.getAsInt('ranksep', 0);
  }

  /** `linetype`: `polyline` or `ortho`, else the default splines. @see SkinParam.java:659-668 */
  getDotSplines(): 'polyline' | 'ortho' | undefined {
    const value = this.getValue('linetype')?.toLowerCase();
    return value === 'polyline' || value === 'ortho' ? value : undefined;
  }

  /** `valueIs("style", "strictuml")`. @see SkinParam.java:347-349, 987-989 */
  strictUmlStyle(): boolean {
    return this.getValue('style')?.toLowerCase() === 'strictuml';
  }

  /** `activityshape`, overridden by `activityshape<<stereo>>`. @see SkinParam.java:1031-1047 */
  useOctagonForActivity(stereotype: Stereotype | undefined): boolean {
    let value = this.getValue('activityshape');
    if (stereotype !== undefined) {
      const value2 = this.getValue(`activityshape${String(stereotype.getLabel(GUILLEMET_DOUBLE_COMPARATOR) ?? null)}`);
      if (value2 !== null) value = value2;
    }
    if (value?.toLowerCase() === 'roundedbox') return false;
    return value?.toLowerCase() === 'octagon';
  }

  /** @see SkinParam.java:1022-1024 */
  getRankdir(): Rankdir {
    return this.rankdir;
  }

  /** @see SkinParam.java:1026-1028 */
  setRankdir(rankdir: Rankdir): void {
    this.rankdir = rankdir;
  }
}

/** PORT-ONLY (ADR-9): the shared `AtomOps`, built on first use (`activity-legacy-skin-param.ts#lazyAtomOps`). */
function lazyAtomOps(create: () => AtomOps): AtomOps {
  let atomOps: AtomOps | undefined;
  const get = (): AtomOps => (atomOps ??= create());
  return {
    calculateDimension: (atom, stringBounder) => get().calculateDimension(atom, stringBounder),
    getStartingAltitude: (atom, stringBounder) => get().getStartingAltitude(atom, stringBounder),
    drawU: (atom, ug) => get().drawU(atom, ug),
  };
}

/** The root style's font, the base configuration the shared `AtomOps` resolves inline sprites against. */
function rootFont(styleBuilder: StyleBuilder): FontConfiguration {
  const root = styleBuilder.getMergedStyle(StyleQueries.ROOT);
  if (root === undefined) throw new Error('state: the style builder has no root style');
  return bridgeFontConfiguration(root.getFontConfiguration(HColorSet.instance()));
}
