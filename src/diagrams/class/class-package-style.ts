/**
 * The theme's tiers for a class diagram's package: what a cluster (`Cluster#drawU`) and a collapsed-empty package leaf
 * (`EntityImageEmptyPackage`) read before csq T11. `class-group-legacy.ts` asks them for the caller tier and hand-built
 * groups (D4), and the ELK adapter still draws with them (#305).
 *
 * A skinparam key carrying `<<label>>` is re-signed with that label at +1000 priority (`FromSkinparamToStyle.java:
 * 292-302,396-408`, `StyleLoader.java:178-186`), so a stereotype-qualified value outranks the plain one whenever the
 * entity carries the label. The theme holds that tier in `ElementColors.*ByStereo` maps
 * (`skinparam-stereo-keys.ts#applyPackageByStereo`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:285-324
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterHeader.java:115-220
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageEmptyPackage.java:91-138
 */
import { ownEntry } from '../../core/own-entry.js';
import type { Theme } from '../../core/theme.js';
import { clusterBucketOf } from '../../core/style-element-scope.js';
import type { ElementColors } from '../../core/theme-graph-colors.js';
import { isTransparentColor, parseColor, type Paint } from '../../core/paint.js';
import { packageFillValue } from './class-namespace-colors.js';
import { BLACK, SKIN_ROUND_CORNER } from './class-paint.js';
import type { LineStyleDash } from '../../core/style-line-style.js';

/** The package style's `RoundCorner` in the class/object family: `A2.5,2.5`/`A3.75,3.75` folder arcs, `rx="2.5"` rects. */
export const PACKAGE_ROUND_CORNER = SKIN_ROUND_CORNER;

/** `FontParam.PACKAGE`'s `defaultColor` (`klimt/font/FontParam.java:67`,
 *  `plantuml.skin:9` `root { FontColor black }`). */
const DEFAULT_FONT_COLOR = BLACK;

/** The symbol a group with no keyword of its own is signed with: `USymbols.PACKAGE` (`Cluster.java:387`). */
export const PACKAGE_SYMBOL = 'package';

/** A group's text colour when no element tier applies -- `plantuml.skin:9`
 *  `root { FontColor black }`. */
export const DEFAULT_GROUP_FONT_COLOR = DEFAULT_FONT_COLOR;

/**
 * The buckets a USymbol cluster's frame reads: `group.<usymbol>` is its own signature (`Cluster.java:291-292`), over the
 * symbol's own bucket, which is the leaf's and may hold a value the cluster never sees.
 */
export function usymbolClusterBucket(theme: Theme, usymbol: string): ElementColors {
  return { ...theme.colors.elements?.[usymbol], ...theme.colors.elements?.[clusterBucketOf(usymbol)] };
}

/** The keywords `ClusterDecoration` resolves to `USymbolFolder` (`USymbols
 *  .java`: `PACKAGE`/`FOLDER`), which this engine draws through the
 *  package-styled folder/rect path, not a USymbol `asBig`. */
export function isFolderFamilyUSymbol(usymbol: string): boolean {
  return usymbol === 'package' || usymbol === 'folder';
}

function packageBucket(theme: Theme): ElementColors | undefined {
  return theme.colors.elements?.package;
}

/** `StyleAtom#clean`: lowercase, `_`/`.` stripped -- the SAME
 *  cleaning `skinparam-key-normalize.ts` applies to the `<<label>>` half of
 *  the key, so the two sides of the lookup agree. */
function cleanStyleTag(tag: string): string {
  return tag.toLowerCase().replace(/[_.]/g, '');
}

/** The stereotype tier: the FIRST of `tags` with a value wins (a priority tie keeps the earlier label's value,
 *  `DarkString.java:50-57`; `renderer-classifier-colors.ts#resolveElementBackground`'s identical convention). */
export function byStereo<T>(map: Readonly<Record<string, T>> | undefined, tags: readonly string[]): T | undefined {
  if (map === undefined) return undefined;
  for (const tag of tags) {
    const v = ownEntry(map, cleanStyleTag(tag));
    if (v !== undefined) return v;
  }
  return undefined;
}

/** A colour that paints nothing (`HColors.transparent()`): upstream emits no
 *  `<text>` for it (`DriverTextSvg.java:92-94`) and `stroke:none` for a
 *  line (`DriverLineSvg` -> `toSvg`). */
export function isNoPaint(color: Paint): boolean {
  return isTransparentColor(color);
}

/** The folder-tab title's own text colour -- `skinparam packageFontColor`/
 *  `skinparam package { FontColor ... }` (the plain tier). A gradient
 *  override is not a text fill here (the plain-string `text()` primitive has
 *  no gradient path), so it falls back to jar's default. */
export function titleFontColor(theme: Theme): string {
  const override = packageBucket(theme)?.font;
  return typeof override === 'string' ? override : DEFAULT_FONT_COLOR;
}

/** Title colour of a cluster (`ClusterHeader#getTitleBlock`) or empty leaf
 *  (`EntityImageEmptyPackage`'s `desc`): `{..., package_, title}
 *  .withStereotype(stereotype)` -- the `packageFontColor<<label>>` tier
 *  first (E3-1), then the plain one. */
export function packageTitleFontColor(theme: Theme, tags: readonly string[]): string {
  // cdd6 T2a: `<style> package { title { FontColor } }` (T1a's `titleFont`)
  // matches the `{..., package_, title}` signature too (`ClusterHeader.java
  // :161-162`; `EntityImageEmptyPackage.java:88`) -- jar juzica-68.
  const pkg = packageBucket(theme);
  return byStereo(pkg?.fontByStereo, tags) ?? plainString(pkg?.titleFont) ?? titleFontColor(theme);
}

/** A `Paint` narrowed to the plain colour a text fill can carry (the
 *  `text()` primitive has no gradient path, {@link titleFontColor}). */
function plainString(paint: Paint | undefined): string | undefined {
  return typeof paint === 'string' ? paint : undefined;
}

/**
 * cdd6 T2a (D2): the title colour of a USymbol cluster (`ClusterHeader
 * #getTitleBlock`, `ClusterHeader.java:120-122` over the `{root, element,
 * <diagram>, <usymbol>, composite, title}` signature `:158-160`,
 * `.withStereotype(stereotype)` `:146-147`) or of an `EntityImageDescription`
 * leaf's `fcTitle` (`EntityImageDescription.java:147-153,172`): the
 * `<sname>FontColor<<label>>` / `.label { FontColor }` tier, then `<sname> {
 * title { FontColor } }`, then `<sname> { FontColor }`. `undefined` = no
 * element tier (the caller keeps its own default). Jar catana-32 / juzica-68.
 */
export function elementTitleFontColor(theme: Theme, sname: string, tags: readonly string[]): string | undefined {
  const b = theme.colors.elements?.[sname];
  return byStereo(b?.fontByStereo, tags) ?? plainString(b?.titleFont) ?? plainString(b?.font);
}

/**
 * cdd6 T2a (D2): the stereotype colour of a USymbol cluster
 * (`ClusterHeader.java:211-215`, `Cluster.getDefaultStyleDefinition(...)
 * .forStereotypeItself(stereotype)` = `{..., group, <usymbol>, stereotype}`
 * + the label, `StyleQuery.java:116-130`) or an
 * `EntityImageDescription` leaf's `fcStereo` (`EntityImageDescription.java
 * :155-157,174`). Both +1000 tiers match that signature: `<sname>
 * StereotypeFontColor<<label>>` ({stereotype, <sname>} + label) and
 * `<sname>FontColor<<label>>` ({<sname>} + label); upstream keeps whichever
 * was REGISTERED LATER (`DarkString.java:54-57`, priority = declaration
 * counter). T1d (fepiko-26-vobi566): the skinparam front-end now records
 * that tie-break itself in `stereoTextFontByStereo`
 * (`skinparam-stereo-keys.ts#applyFontColorByStereo`), so it is read FIRST;
 * `stereotypeFontByStereo`/`fontByStereo` remain as the fallback for a value
 * set by the `<style>` block front-end alone (`style-map-element.ts
 * #collectTagFontColor`), which does not populate the merged field. Then
 * `<sname> { stereotype { FontColor } }`, then `<sname> { FontColor } }`.
 */
export function elementStereoFontColor(theme: Theme, sname: string, tags: readonly string[]): string | undefined {
  const b = theme.colors.elements?.[sname];
  return (
    byStereo(b?.stereoTextFontByStereo, tags) ??
    byStereo(b?.stereotypeFontByStereo, tags) ??
    byStereo(b?.fontByStereo, tags) ??
    b?.stereotypeFont ??
    plainString(b?.font)
  );
}

/**
 * cdd6 T2a (D2): the dash half of `Style#getStroke` (`Style.java:299-320`)
 * for a signature holding each of `snames` (in the caller's precedence
 * order) plus the entity's stereotype labels: every `<sname>BorderStyle
 * <<label>>` tier first (+1000, `FromSkinparamToStyle.java:292-302,396-408`),
 * then every plain `<sname> { LineStyle }`. `undefined` = no LineStyle
 * declared (solid).
 */
export function elementLineStyle(
  theme: Theme,
  snames: readonly string[],
  tags: readonly string[],
): LineStyleDash | undefined {
  const buckets = snames.map((s) => theme.colors.elements?.[s]);
  for (const b of buckets) {
    const hit = byStereo(b?.lineStyleByStereo, tags);
    if (hit !== undefined) return hit;
  }
  return buckets.find((b) => b?.lineStyle !== undefined)?.lineStyle;
}

/** Cluster border (`Cluster.java:316-320`): `packageBorderColor<<label>>`,
 *  then `packageBorderColor`, then `<style> package { LineColor }` (cdd5-T5c:
 *  the folder signature `{..., group, package_}`, `Cluster.java:291` with
 *  `USymbols.PACKAGE`, `:386-388`, matches the `package` selector -- jar
 *  cevoti-40/guxico-27), then the caller's style default. The relative
 *  rank of the two plain tiers is not jar-verified (no fixture sets both). */
export function packageBorderColor(
  theme: Theme,
  tags: readonly string[],
  fallback: string,
  usymbol = PACKAGE_SYMBOL,
): Paint {
  return packageTaggedBorder(theme, tags, usymbol) ?? packageUntaggedBorder(theme) ?? fallback;
}

/**
 * `Cluster.java:317-320` hands the frame one colour; a gradient stays whole for its rect and path, and each `ULine`
 * takes the first colour (`DriverLineSvg.java:76-82`). A solid keeps the flat field above the bucket.
 */
function packageUntaggedBorder(theme: Theme): Paint | undefined {
  const styled = packageBucket(theme)?.border;
  return typeof styled === 'object' ? styled : (theme.colors.graph.packageBorder ?? styled);
}

/** The two tiers above the flat package border: `packageBorderColor<<label>>`, then (dss T3b, D2a) `group.<symbol>`,
 *  the frame's own merged `LineColor` (`Cluster.java:312-319` off the `Cluster.java:290-293` signature), which
 *  `group { LineColor }` and `classDiagram { LineColor }` reach. */
function packageTaggedBorder(theme: Theme, tags: readonly string[], usymbol: string): Paint | undefined {
  return (
    byStereo(packageBucket(theme)?.borderByStereo, tags) ?? theme.colors.elements?.[clusterBucketOf(usymbol)]?.border
  );
}

/** Cluster stroke (`Cluster#getStrokeInternal` -> `style.getStroke()`):
 *  `packageBorderThickness<<label>>` (giraca-14), then the plain key, then
 *  the caller's style default. */
export function packageBorderThickness(theme: Theme, tags: readonly string[], fallback: number): number {
  return (
    byStereo(packageBucket(theme)?.lineThicknessByStereo, tags) ?? theme.colors.graph.packageBorderThickness ?? fallback
  );
}

/** Empty-leaf stroke (`EntityImageEmptyPackage.java:103` `style.getStroke`):
 *  the stereotype tier over the leaf's own element-bucket thickness. */
export function emptyPackageThickness(theme: Theme, tags: readonly string[], fallback: number): number {
  const pkg = packageBucket(theme);
  return byStereo(pkg?.lineThicknessByStereo, tags) ?? pkg?.lineThickness ?? fallback;
}

/** Empty-leaf border: the stereotype tier over the leaf's existing cascade
 *  (`class-group-legacy.ts#legacyEmptyPackageLooks`). */
export function emptyPackageBorder(theme: Theme, tags: readonly string[], fallback: Paint): Paint {
  return byStereo(packageBucket(theme)?.borderByStereo, tags) ?? fallback;
}

/**
 * Cluster stereotype colour -- `ClusterHeader#getStereoBlockWithoutLegend`
 * (`ClusterHeader.java:209-215`): `{..., package_, group}
 * .forStereotypeItself(stereotype)`. The +1000 stereotype tiers first
 * (`packageStereotypeFontColor<<label>>`, `packageFontColor<<label>>`), then
 * the plain `{stereotype, package_}` value (E3-2, dojanu-92's red «Dummy»),
 * then the plain `{package_}` title colour.
 */
export function clusterStereoFontColor(theme: Theme, tags: readonly string[]): string {
  const pkg = packageBucket(theme);
  return (
    byStereo(pkg?.stereotypeFontByStereo, tags) ??
    byStereo(pkg?.fontByStereo, tags) ??
    pkg?.stereotypeFont ??
    titleFontColor(theme)
  );
}

/**
 * Empty-leaf stereotype colour -- the LEGACY `FontConfiguration.create(
 * skinParam, FontParam.PACKAGE_STEREOTYPE, stereotype)` (`EntityImageEmptyPackage
 * .java:134-135`) -> `SkinParam#getFontHtmlColor` (`SkinParam.java:484-505`):
 * `packageStereotypeFontColor<<label>>`, then `packageStereotypeFontColor`,
 * then the FontParam default. It never reads `packageFontColor`.
 */
export function emptyPackageStereoFontColor(theme: Theme, tags: readonly string[]): string {
  const pkg = packageBucket(theme);
  return byStereo(pkg?.stereotypeFontByStereo, tags) ?? pkg?.stereotypeFont ?? DEFAULT_FONT_COLOR;
}

/** The package title face -- `plantuml.skin:72-76,94-98` (`package { title {
 *  FontStyle bold } }`) unless `skinparam packageFontStyle` overrides it
 *  (cdd3-T21 E3-5: `addConFont`, `FromSkinparamToStyle.java:278`, a
 *  skinparam-priority `FontStyle` on `{package_}`; nijeli-04's `normal`
 *  draws every title without `font-weight`). */
export function packageTitleFaces(theme: Theme): { readonly bold: boolean; readonly italic: boolean } {
  return theme.colors.elements?.package?.fontStyle ?? { bold: true, italic: false };
}

/** `skinparam packageFontName` (cdd3-T21 E3-5) over the diagram font. */
export function packageTitleFontFamily(theme: Theme): string {
  return theme.colors.elements?.package?.fontFamily ?? theme.fontFamily;
}

/** `skinparam packageFontSize N` / `skinparam package { FontSize N }` over
 *  the diagram default (G2 N18, `pixexi-81-sete111`). */
export function packageTitleFontSize(theme: Theme): number {
  return theme.colors.elements?.package?.fontSize ?? theme.fontSize;
}

/**
 * CDD T18b: the populated-namespace cluster's own `...package_,group` unstyled back (`Cluster.java:288-298`) --
 * `plantuml.skin:102-104`'s `group { BackGroundColor transparent }`. The leaf must not share it.
 */
const PACKAGE_CLUSTER_BACKGROUND_DEFAULT = 'none';

/** A cluster's fill off the theme, from its own inline colour when it has one (`Cluster.java:752-759`). */
export function namespaceColorFill(color: string | undefined, theme: Theme, usymbol?: string): Paint {
  if (color !== undefined) return packageFillValue(parseColor(color));
  // dss T3b (D2a): `Cluster.getStyle` (`Cluster.java:385-391`) signs the frame `group` + its symbol's SNames,
  // `USymbols.PACKAGE` (`package_`) for a bare `package` (`:387`), and `Cluster.getBackColor` (`:701-710`) reads
  // `BackGroundColor` off it. `group.<symbol>` holds that merged value (`style-element-scope.ts#clusterRows`), so
  // `classDiagram { BackgroundColor }` and `group { BackgroundColor }` reach the frame; the flat tiers stay below.
  const scoped = theme.colors.elements?.[clusterBucketOf(usymbol ?? PACKAGE_SYMBOL)]?.background;
  if (scoped !== undefined) return packageFillValue(scoped);
  return packageFillValue(parseColor(theme.colors.graph.packageBackground ?? PACKAGE_CLUSTER_BACKGROUND_DEFAULT));
}
