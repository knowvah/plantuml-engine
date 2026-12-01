/**
 * renderer-cluster.ts — T17: assembles `Cluster` (T12) for one container
 * `DescriptionNodeGeo` (`children.length > 0`). Unlike a leaf entity,
 * `Cluster#drawU` reads its own absolute position off `ClusterGeometry
 * .position` (a `UTranslate`) internally — the caller passes the
 * un-translated `ug` (see `Cluster.ts`'s `ClusterDecoration#drawU`).
 */
import { styleFont, stylePaint, type DescriptionEntityStyle } from './description-entity-style.js';
import { callerPaint, callerValue, type CallerRead } from './description-caller-tier.js';
import { PAINT_NONE } from '../../core/svg.js';
import { bareEntityName } from './namespace-groups.js';
import type { Theme } from '../../core/theme.js';
import { resolveColorToSvgHex } from '../../core/klimt/color/HColorSet.js';
import { resolveElementShadowing } from '../../core/theme.js';
import {
  resolveClusterTitleAlignment,
  resolveElementRoundCorner,
  stereotypeFontColor,
  stereotypePaint,
} from '../../core/theme-element-resolve.js';
import type { Paint } from '../../core/paint.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import { HorizontalAlignment, horizontalAlignmentFromString } from '../../core/klimt/geom/HorizontalAlignment.js';
import { TextBlockUtils } from '../../core/klimt/shape/TextBlockUtils.js';
import { GUILLEMET_DEFAULT } from '../../core/text/Guillemet.js';
import { FontStyle, type FontConfiguration } from '../../core/klimt/shape/UText.js';
import { buildTextBlock } from '../../core/svek/image/EntityImageDescriptionSupport.js';
import { buildClusterTitle } from '../../core/svek/image/EntityImageDescriptionClusterTitle.js';
import {
  Cluster,
  type ClusterGroupInfo,
  type ClusterHeaderInfo,
  type ClusterStyleDefaults,
  type ClusterSymbolInfo,
} from '../../core/svek/Cluster.js';
import { makeAtomImageResolverFor } from '../../core/creole-atoms-image-resolver.js';
import { spriteDimsLookupFor, type SpriteRegistry } from '../../core/sprite-commands.js';
import type { TextBlock } from '../../core/klimt/shape/TextBlock.js';
import { buildStereo, resolveStereotypeSprite } from '../../core/svek/image/EntityImageDescriptionDelegates.js';
import type { USymbol } from '../../core/descriptive-keywords.js';
import { clusterBucketOf, clusterTitleBucketOf } from '../../core/style-element-scope.js';
import { rawStereotypeLabels } from './parse-helpers.js';
import type { DescriptionNodeGeo } from './layout-helpers.js';
import {
  paintTextColor,
  resolvePackageStyle,
  resolveSymbol,
  stereotypeTextFont,
  textFont,
} from '../../core/decoration/symbol/usymbol-resolve.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { parseColorOverride, lineStyleStroke } from './renderer-color-override.js';
import { drawKermorGroupNote } from './renderer-cluster-note.js';

/** Jar-observed default cluster border width for `package`/`folder`
 *  (folder-tab-decorated) containers only (`test-results/dot-cache/
 *  component/sacuso-94-gugi476/in.svg`: `stroke-width:1.5`; re-verified
 *  unstyled in `dujodu-23-viba393`). */
const CLUSTER_STROKE_WIDTH = 1.5;
/** Jar-observed unstyled `package`/`folder` cluster border color
 *  (`component/dujodu-23-viba393`: `stroke:#000000`, no skinparam/style
 *  override present) — deliberately NOT `theme.colors.graph.packageBorder`
 *  (`#999999`): that shared theme field is also read by the class-diagram
 *  renderer (`src/diagrams/class/renderer.ts`, out of G1 scope) and its
 *  value is grep-verified to appear in ZERO description-corpus goldens
 *  (`grep -l 'stroke:#999999'` over every cached `in.svg` — no match), so
 *  this description-local constant avoids touching a value another,
 *  out-of-scope diagram type also depends on. */
const FOLDER_BORDER_DEFAULT = '#000000';
/** Jar-observed default cluster border color/width/corner-rounding for
 *  every OTHER container USymbol (`component`, `frame`, `node`, `cloud`,
 *  `card`, …) — matches the LEAF-entity default exactly, not the
 *  folder/package one. `buildStyleDefaults` (pre-fix) applied
 *  `CLUSTER_STROKE_WIDTH`/`theme.colors.graph.packageBorder` (folder-style)
 *  to EVERY container regardless of USymbol, which upstream never does:
 *  `Cluster.java#manageEntryExitPoint`'s style lookup
 *  (`getDefaultStyleDefinition(diagramType, uSymbol, groupType)`) is keyed
 *  per-USymbol, and only `USymbolFolder`'s own style differs from the
 *  generic element default. Jar-verified (unstyled, no color override) on
 *  4 distinct symbol types: `component/catari-10-xiza828` (nested
 *  `component`), `component/saxosu-09-nodi002` (`frame`),
 *  `component/bijoko-90-riro507` (`node`), `component/detona-13-ziko113`
 *  (`cloud`), `component/temufu-00-rira888` (`card`) — all `stroke:
 *  #181818;stroke-width:1` with `rx="2.5" ry="2.5"` where the shape draws
 *  a plain rounded rect (G1 I5c/I5d, "component-container-cluster default
 *  border/stroke gap", ledgered NOT FIXED until this iteration). */
const NON_FOLDER_BORDER_DEFAULT = '#181818';
const NON_FOLDER_STROKE_WIDTH = 1;
/** `URectangle.ts#build` halves `roundCorner` into the emitted `rx`/`ry`
 *  (`roundCorner / 2`) — 5.0 here reproduces the jar-verified `rx="2.5"`
 *  above, matching leaf entities' own `ENTITY_ROUND_CORNER` constant
 *  (`renderer-entity.ts`). */
const NON_FOLDER_ROUND_CORNER = 5.0;
/** Stereotype text style flags — same convention as `renderer-entity.ts`'s
 *  `STEREOTYPE_STYLES` (italic, same size as the title — see
 *  `renderer-symbol.ts#textFont`'s doc comment). */
const STEREOTYPE_STYLES: ReadonlySet<FontStyle> = new Set([FontStyle.ITALIC]);
/** A group/container title is always BOLD — `abel/Entity.java
 *  #getFontConfigurationForTitle` resolves EVERY group title's font via
 *  `FontParam.PACKAGE` (`getTitleFontParam`: only `GroupType.STATE` uses a
 *  different param, unreachable for description diagrams) with
 *  `inPackageTitle=true`; `FontParam#getDefaultFontFace` (`klimt/font/
 *  FontParam.java:167-172`) returns `UFontFace.bold()` whenever
 *  `inPackageTitle` is true, regardless of the container's own keyword
 *  (`frame`/`node`/`package`/… all bold their title the same way — G1 I2
 *  finding, jar-verified against `component/balomu-94-kegi822`,
 *  `bijoko-90-riro507`, `bisedo-29-kone620`). Leaf-entity titles never get
 *  this (`renderer-entity.ts`'s `fontTitle` carries no style flags). */
/** `SName.group` (`Cluster.java:291,293`): the SName every non-state cluster signature carries. */
const GROUP_SNAME = 'group';
/** The universal selectors every style signature contains (`Cluster.java:291`). */
const ROOT_SELECTORS = ['root', 'element'] as const;
const TITLE_STYLES: ReadonlySet<FontStyle> = new Set([FontStyle.BOLD]);

/** `USymbolFolder`'s style is the only container USymbol whose jar default
 *  diverges from the generic element default — see `NON_FOLDER_*`/
 *  `FOLDER_BORDER_DEFAULT`'s doc comments. */
function isFolderStyled(symbol: USymbol): boolean {
  return symbol === 'package' || symbol === 'folder';
}

/** What {@link buildHeader} reads beyond the node: the diagram's sprites (both paths: `<$sprite>` in the
 *  title and a sprite stereotype) and, on the ELK path only, the title block's own alignment. */
export interface HeaderOptions {
  readonly sprites: SpriteRegistry | undefined;
  readonly alignment?: HorizontalAlignment;
}

/** `ClusterHeader.java:197-207`: one centered guillemet line per visible tag, or an empty block. */
function labelBlock(node: DescriptionNodeGeo, theme: Theme, styleLabels: readonly string[]): TextBlock {
  if (node.stereotype === undefined || node.stereotype.length === 0) return TextBlockUtils.empty(0, 0);
  // `Display.create(visibleStereotypes)` takes the RAW `<<...>>` runs (`CucaDiagram.java:596-602`, DOUBLE_COMPARATOR)
  // and the creole parser's `Guillemet#manageGuillemet` (`CreoleParser.java:175`) turns each into `«x»` -- except a
  // run holding a creole tag (`<< <U+00B5>Service >>`), which its `[^<>]` class rejects and stays literal.
  const raw = rawStereotypeLabels(node.stereotype);
  const lines = node.stereotype.map((label, i) => (raw?.[i] === undefined ? `<<${label}>>` : raw[i]));
  // `style.getFontConfiguration` and `getTitleHorizontalAlignment` (`ClusterHeader.java:226-231`).
  const styled = styleFont(node.entityStyle?.clusterStereo);
  const align = node.entityStyle?.clusterTitle?.getHorizontalAlignment() ?? HorizontalAlignment.CENTER;
  const guillemet = {
    start: theme.colors.graph.guillemetStart ?? GUILLEMET_DEFAULT.start,
    end: theme.colors.graph.guillemetEnd ?? GUILLEMET_DEFAULT.end,
  };
  if (styled !== undefined) return buildTextBlock(lines.join('\n'), styled, align, undefined, 0, guillemet);
  const font = stereotypeTextFont(theme, node.symbol, node.stereotype, STEREOTYPE_STYLES);
  const color = stereotypeFontColor(theme, node.symbol, 'stereotype', styleLabels);
  return buildTextBlock(
    lines.join('\n'),
    color === undefined ? font : { ...font, color },
    align,
    undefined,
    0,
    guillemet,
  );
}

/** `ClusterHeader#getTitleBlock`'s `label.create9(fontConfiguration, alignment, g.getSkinParam(),
 *  style.wrapWidth())` (`ClusterHeader.java:129`, upstream 927f7531ddf): the title wraps at the title style's
 *  `MaximumWidth`. */
function headerTitle(
  node: DescriptionNodeGeo,
  titleFont: FontConfiguration,
  alignment: HorizontalAlignment,
  options: HeaderOptions | undefined,
): TextBlock {
  return buildClusterTitle(node.display, titleFont, alignment, {
    resolveAtomImage: options === undefined ? undefined : makeAtomImageResolverFor(options.sprites)(titleFont),
    wrapWidth: node.entityStyle?.clusterTitle?.wrapWidth(),
  });
}

/** The pre-dsq title font, for a group with no stored title style (D2's entity-less fallback). */
function legacyTitleFont(node: DescriptionNodeGeo, theme: Theme, styleLabels: readonly string[]): FontConfiguration {
  const symbolFont = textFont(theme, node.symbol, 0, TITLE_STYLES);
  // dss T3a: `ClusterHeader.java:157-165` signs the title `..., <uSymbol>, composite, title`; the style engine's value
  // for it (`style-element-scope.ts#clusterTitleRows`) replaces the symbol bucket's `font`.
  const scoped = theme.colors.elements?.[clusterTitleBucketOf(node.symbol)]?.font;
  const baseFont = scoped === undefined ? symbolFont : { ...symbolFont, color: paintTextColor(scoped) };
  const tagged = stereotypeFontColor(theme, node.symbol, 'title', styleLabels);
  return tagged === undefined ? baseFont : { ...baseFont, color: tagged };
}

export function buildHeader(node: DescriptionNodeGeo, theme: Theme, options?: HeaderOptions): ClusterHeaderInfo {
  // `ClusterHeader.java:111`: the title font is built with `g.getColors()`, so an inline `text:` colour wins.
  const text = node.color === undefined ? undefined : parseColorOverride(node.color).text;
  // `<sname>FontColor<<label>>` re-signs the group's style (+1000, `Cluster.java:387-392` signs the stereotype); the
  // group's own inline `text:` is applied last.
  const styleLabels = node.styleStereotype ?? node.stereotype ?? [];
  // dsq T6: `ClusterHeader#getStyle`'s font (`ClusterHeader.java:121-123,142-147`); the theme only without one (D2).
  const clusterTitle = node.entityStyle?.clusterTitle;
  const base = styleFont(clusterTitle) ?? legacyTitleFont(node, theme, styleLabels);
  const titleFont = text === undefined ? base : { ...base, color: text };
  const styleAlignment =
    clusterTitle === undefined
      ? resolveClusterTitleAlignment(theme, node.symbol)
      : (clusterTitle.getHorizontalAlignment() ?? HorizontalAlignment.LEFT);
  // `ClusterHeader.java:117-119` builds the title with the full `Display#create`, so a `<$sprite>` in a
  // group's label measures and draws; the ELK path (cdd8 T3b) also passes `style.getHorizontalAlignment()`.
  const natural =
    node.naturalAlignment === undefined
      ? undefined
      : node.naturalAlignment === 'left'
        ? HorizontalAlignment.LEFT
        : HorizontalAlignment.RIGHT;
  const alignment = natural ?? options?.alignment ?? styleAlignment;
  const title = headerTitle(node, titleFont, alignment, options);
  // G1 I5b: one guillemet line per stereotype tag, same convention as
  // `EntityImageDescriptionSupport.ts#buildStereo` -- ClusterHeader.java
  // :197-207 (`Display.create(visibleStereotypes)`) stacks ALL tags, not
  // just the first.
  // `ClusterHeader.java:187-188`: `stereotype.getSprite(skinParam)` is tested FIRST; a hit replaces the
  // label block (same `buildStereo` the leaf path calls, `EntityImageDescription.java:192-201`).
  const sprite = resolveStereotypeSprite(
    node.stereotypeSprite,
    options?.sprites === undefined ? undefined : spriteDimsLookupFor(options.sprites),
  );
  const stereo =
    sprite === undefined
      ? labelBlock(node, theme, styleLabels)
      : buildStereo(
          [],
          titleFont,
          options === undefined ? undefined : makeAtomImageResolverFor(options.sprites)(titleFont),
          sprite,
        );
  return {
    title,
    stereo,
    titleHorizontalAlignment: styleAlignment,
  };
}

/** The bare `root`/`element` BackgroundColor as a drawable colour, when a style or skin set one. */
function rootBackground(theme: Theme): string | undefined {
  const raw = theme.colors.graph.rootElementBackground;
  return raw === undefined ? undefined : resolveColorToSvgHex(raw);
}

/**
 * gtc T1/T2: a container's fill. `Cluster#getStyle` (`Cluster.java:387-392`) merges every declaration matching
 * `root, element, <diagram>, group, <uSymbol SNames>` (`:288-298`); `Cluster.getBackColor` (`:704-715`) reads
 * `BackGroundColor` off it. Upstream the LATER declaration wins (`StyleIndex#computeMergedStyle`,
 * `StyleIndex.java:220-229`, OVERWRITE_EXISTING_VALUE), over `plantuml.skin:102-103`'s `group { BackGroundColor
 * transparent }`. The theme keeps no declaration order, so the tiers run most-specific first (the container's own
 * USymbol bucket, the `group` bucket, the `package` bucket, then `root`), which agrees with source order whenever the
 * style is written general-to-specific. Under D3's gate `group.<symbol>` holds that merged value itself and is read
 * first (D2a): the symbol's own bucket is the leaf's signature (`EntityImageDescription.java:162-166`).
 */
function clusterBackground(theme: Theme, symbol: USymbol, stereotypes: readonly string[]): Paint {
  return (
    stereotypePaint(theme, symbol, 'background', stereotypes) ??
    theme.colors.elements?.[clusterBucketOf(symbol)]?.background ??
    theme.colors.elements?.[symbol]?.background ??
    theme.colors.elements?.[GROUP_SNAME]?.background ??
    theme.colors.graph.packageBackground ??
    rootBackground(theme) ??
    PAINT_NONE
  );
}

/**
 * gtc T2: a container's border colour (`Cluster.java:312-319`, `style.value(PName.LineColor)`), same signature and
 * tiers as {@link clusterBackground}. The last tier is the bare `root`/`element` LineColor, read off the theme's
 * ordered `styleOverrides` (a plain `theme.colors.border` cannot say whether a style set it); `fallback` is the
 * skin's default for the symbol.
 */
function clusterBorder(theme: Theme, symbol: USymbol, fallback: string, stereotypes: readonly string[]): Paint {
  return (
    stereotypePaint(theme, symbol, 'border', stereotypes) ??
    theme.colors.elements?.[clusterBucketOf(symbol)]?.border ??
    theme.colors.elements?.[symbol]?.border ??
    theme.colors.elements?.[GROUP_SNAME]?.border ??
    rootLineColor(theme) ??
    fallback
  );
}

/** The last bare `root`/`element` LineColor declared in a `<style>`, same last-wins walk as
 *  `style-map-element.ts#resolveRootElementProperty`. */
function rootLineColor(theme: Theme): string | undefined {
  let raw: string | undefined;
  for (const selector of ROOT_SELECTORS) raw = theme.styleOverrides?.[selector]?.['linecolor'] ?? raw;
  return raw === undefined ? undefined : resolveColorToSvgHex(raw);
}

export function buildStyleDefaults(
  theme: Theme,
  symbol: USymbol,
  stereotypes: readonly string[] = [],
  entityStyle?: DescriptionEntityStyle,
): ClusterStyleDefaults {
  const cluster = entityStyle?.cluster;
  return cluster === undefined
    ? legacyStyleDefaults(theme, symbol, stereotypes)
    : styledDefaults({ theme, style: cluster.style, query: cluster.query }, symbol, stereotypes);
}

/**
 * dsq T6 (#250): `Cluster#drawU` off `getStyle()` (`Cluster.java:310-366,387-392`): `style.getShadowing()` (`:316-317`),
 * `LineColor` (`:319`), `RoundCorner` (`:321`), `DiagonalCorner` (`:328`), `getStrokeInternal` (`:402-407`) and
 * `getBackColor(style)` (`:686-695`, the group's inline BACK first, applied by core `Cluster`). D4: a caller theme kept
 * its pre-dsq reach on the fill and the shadow, both theme reads before.
 */
function styledDefaults(read: CallerRead, symbol: USymbol, stereotypes: readonly string[]): ClusterStyleDefaults {
  const style = read.style;
  const legacyBack = clusterBackground(read.theme, symbol, stereotypes);
  const legacyShadow = resolveElementShadowing(read.theme, symbol, stereotypes);
  return {
    shadowing: callerValue(read, 'Shadowing', legacyShadow, style.getShadowing()),
    roundCorner: style.value('RoundCorner').asDouble(),
    strictUmlStyle: false,
    diagonalCorner: style.value('DiagonalCorner').asDouble(),
    lineColorDefault: stylePaint(style, 'LineColor') ?? PAINT_NONE,
    backGroundColorDefault: callerPaint(
      read,
      'BackGroundColor',
      legacyBack,
      stylePaint(style, 'BackGroundColor') ?? PAINT_NONE,
    ),
    strokeDefault: style.getStroke(),
  };
}

/** The pre-dsq theme expressions, for a group with no stored style (D2's entity-less fallback). */
function legacyStyleDefaults(theme: Theme, symbol: USymbol, stereotypes: readonly string[]): ClusterStyleDefaults {
  const folder = isFolderStyled(symbol);
  return {
    shadowing: resolveElementShadowing(theme, symbol, stereotypes),
    // G1 I10: folder-style clusters use the same roundCorner as every other container (jar-verified `A2.5,2.5`
    // arcs on component/fetefi-28-figu176, sacuso-94-gugi476, texacu-57-daci050, vovuru-39-sula650).
    roundCorner: resolveElementRoundCorner(theme, symbol) ?? NON_FOLDER_ROUND_CORNER,
    strictUmlStyle: false,
    diagonalCorner: 0,
    lineColorDefault: clusterBorder(
      theme,
      symbol,
      folder ? FOLDER_BORDER_DEFAULT : NON_FOLDER_BORDER_DEFAULT,
      stereotypes,
    ),
    backGroundColorDefault: clusterBackground(theme, symbol, stereotypes),
    strokeDefault: UStroke.withThickness(folder ? CLUSTER_STROKE_WIDTH : NON_FOLDER_STROKE_WIDTH),
  };
}

/**
 * `Cluster#drawU`'s `!pragma kermor on` branch (`Cluster.java:302-307`): the TOP then the BOTTOM group note draw
 * before the cluster's own comment and symbol. `group.isHidden()` returns first (`:298-300`); the caller
 * (`renderer-draw-sequence.ts#drawClusters`) already skips hidden containers.
 */
class NotedCluster extends Cluster {
  constructor(
    args: ConstructorParameters<typeof Cluster>,
    private readonly notes: NonNullable<DescriptionNodeGeo['kermorNotes']>,
    private readonly theme: Theme,
    private readonly sprites: SpriteRegistry | undefined,
  ) {
    super(...args);
  }

  override drawU(ug: UGraphic): void {
    if (this.notes.top !== undefined) drawKermorGroupNote(ug, this.notes.top, this.theme, this.sprites);
    if (this.notes.bottom !== undefined) drawKermorGroupNote(ug, this.notes.bottom, this.theme, this.sprites);
    super.drawU(ug);
  }
}

/** Builds the `Cluster` for one container node, ready to `drawU(ug)`
 *  (absolute position resolved internally — see module doc comment). */
export function buildCluster(node: DescriptionNodeGeo, theme: Theme, uid: string, sprites?: SpriteRegistry): Cluster {
  // `Cluster.java:312-319,683-692`: the group's inline `#back;line:x` colours (`Colors`) outrank its style.
  const override = node.color === undefined ? {} : parseColorOverride(node.color);
  const group: ClusterGroupInfo = {
    hidden: false,
    name: bareEntityName(node.id),
    uid,
    qualifiedName: node.id,
    location: null,
    isRoot: false,
    lineColorOverride: override.line ?? null,
    backColorOverride: override.back ?? null,
    specificLineStroke: lineStyleStroke(override.lineStyle) ?? null,
    // `Cluster.java:339` `group.getUrl99()` (T4 resolved it onto the geo with topurl).
    url: node.url ?? null,
  };
  const symbolInfo: ClusterSymbolInfo = {
    // A `domain`/`requirement` group has no `USymbol` (`CommandCreateDomain`, `USymbols.java:122-181`): `Cluster` draws
    // it through the package style and gives it no magnetic border (`Cluster.java:357-367,728-729`).
    symbol: node.groupType === undefined ? resolveSymbol(node.symbol, theme) : null,
    packageStyle: null,
    // `skinParam.packageStyle()` (`Cluster.java:357-359`): a group with no symbol of its own (null `toUSymbol()`)
    // falls through `ClusterDecoration#guess` to it, and draws nothing when that is null as well.
    defaultPackageStyle: resolvePackageStyle(theme),
    // `skinParam.getStereotypeAlignment()` (`Cluster.java:374`, `SkinParam.java:741-747`).
    stereoAlignment: horizontalAlignmentFromString(theme.stereotypeAlignment ?? null) ?? HorizontalAlignment.CENTER,
  };
  const args: ConstructorParameters<typeof Cluster> = [
    group,
    buildHeader(node, theme, { sprites }),
    { position: new UTranslate(node.x, node.y), width: node.width, height: node.height },
    buildStyleDefaults(theme, node.symbol, node.styleStereotype ?? node.stereotype ?? [], node.entityStyle),
    symbolInfo,
  ];
  return node.kermorNotes === undefined
    ? new Cluster(...args)
    : new NotedCluster(args, node.kermorNotes, theme, sprites);
}
