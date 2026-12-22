/**
 * What a class diagram's group read off the theme before csq T11: the answer under a caller theme for a property the
 * document left at the skin's (D4, `class-group-looks.ts`), and for a hand-built group with no core entity.
 *
 * Upstream: `svek/Cluster.java:352-405`, `svek/ClusterHeader.java:117-220`,
 * `svek/image/EntityImageEmptyPackage.java:94-143`.
 */
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import { FontStyle, type FontConfiguration } from '../../core/klimt/shape/UText.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import type { Paint } from '../../core/paint.js';
import type { LineStyleDash } from '../../core/style-line-style.js';
import type { Theme } from '../../core/theme.js';
import { resolveElementMinimumWidth } from '../../core/theme-element-resolve.js';
import type { Namespace } from './ast.js';
import type { GroupLooks, GroupSubject } from './class-group-looks.js';
import type { GroupTitle } from './class-group-title.js';
import { styledNumber } from './class-image-style.js';
import { BLACK } from './class-paint.js';
import {
  byStereo,
  clusterStereoFontColor,
  DEFAULT_GROUP_FONT_COLOR,
  elementLineStyle,
  elementStereoFontColor,
  elementTitleFontColor,
  emptyPackageBorder,
  emptyPackageStereoFontColor,
  emptyPackageThickness,
  isFolderFamilyUSymbol,
  namespaceColorFill,
  PACKAGE_ROUND_CORNER,
  PACKAGE_SYMBOL,
  packageBorderColor,
  packageBorderThickness,
  packageTitleFaces,
  packageTitleFontColor,
  packageTitleFontFamily,
  packageTitleFontSize,
  usymbolClusterBucket,
} from './class-package-style.js';

/** `plantuml.skin:102-114`: `group { LineThickness 1.0; package, folder { LineThickness 1.5; LineColor black } }`. */
export const GROUP_STROKE_WIDTH = 1;
export const PACKAGE_STROKE_WIDTH = 1.5;
/** `plantuml.skin:91-93`: the generic element's thickness, which `{package_, title}` keeps (`gatula-10-bifu561`). */
const EMPTY_PACKAGE_STROKE_WIDTH = 0.5;
/** `FontParam.PACKAGE_STEREOTYPE` (`klimt/font/FontParam.java:70`): 14pt italic. */
const PACKAGE_STEREOTYPE_FONT_SIZE = 14;
/** The class engine read no cluster's floor off the theme but a port frontier's ({@link callerFrontierFloor}). */
const LEGACY_MINIMUM_WIDTH = 0;
const BOLD: ReadonlySet<FontStyle> = new Set([FontStyle.BOLD]);
const ITALIC: ReadonlySet<FontStyle> = new Set([FontStyle.ITALIC]);

function strokeOf(thickness: number, dash: LineStyleDash | undefined): UStroke {
  return dash === undefined
    ? UStroke.withThickness(thickness)
    : new UStroke(dash.dashVisible, dash.dashSpace, thickness);
}

function titleOf(font: FontConfiguration, theme: Theme): GroupTitle {
  return { font, alignment: HorizontalAlignment.CENTER, wrapWidth: 0, sprites: theme.sprites };
}

function packageTitleStyles(theme: Theme): ReadonlySet<FontStyle> {
  const faces = packageTitleFaces(theme);
  const styles = new Set<FontStyle>();
  if (faces.bold) styles.add(FontStyle.BOLD);
  if (faces.italic) styles.add(FontStyle.ITALIC);
  return styles;
}

/** The title of a folder-family cluster and of an empty package: `{..., package_, title}` (`ClusterHeader.java:161-162`). */
function packageTitle(tags: readonly string[], theme: Theme): GroupTitle {
  const font: FontConfiguration = {
    family: packageTitleFontFamily(theme),
    size: packageTitleFontSize(theme),
    color: packageTitleFontColor(theme, tags),
    styles: packageTitleStyles(theme),
  };
  return titleOf(font, theme);
}

function folderLooks({ usymbol, tags }: GroupSubject, theme: Theme): GroupLooks {
  return {
    back: namespaceColorFill(undefined, theme, usymbol),
    border: packageBorderColor(theme, tags, BLACK, usymbol),
    stroke: strokeOf(packageBorderThickness(theme, tags, PACKAGE_STROKE_WIDTH), undefined),
    roundCorner: PACKAGE_ROUND_CORNER,
    diagonalCorner: 0,
    shadowing: 0,
    minimumWidth: LEGACY_MINIMUM_WIDTH,
    title: packageTitle(tags, theme),
    stereo: {
      family: packageTitleFontFamily(theme),
      size: packageTitleFontSize(theme),
      color: clusterStereoFontColor(theme, tags),
      styles: ITALIC,
    },
  };
}

function usymbolThickness(usymbol: string, tags: readonly string[], theme: Theme): number {
  const own = theme.colors.elements?.[usymbol];
  return byStereo(own?.lineThicknessByStereo, tags) ?? own?.lineThickness ?? GROUP_STROKE_WIDTH;
}

/** The frame of a cluster with a symbol of its own, which the ELK adapter draws with too (#305). */
export function usymbolFrame(
  usymbol: string,
  tags: readonly string[],
  theme: Theme,
): Pick<GroupLooks, 'back' | 'border' | 'stroke'> {
  const specific = usymbolClusterBucket(theme, usymbol);
  const border = byStereo(specific.borderByStereo, tags) ?? specific.border ?? theme.colors.graph.packageBorder;
  return {
    back: specific.background ?? namespaceColorFill(undefined, theme, usymbol),
    border: border ?? theme.colors.border,
    stroke: strokeOf(usymbolThickness(usymbol, tags, theme), elementLineStyle(theme, [usymbol, 'group'], tags)),
  };
}

/**
 * A cluster with a symbol of its own: `{..., group, <usymbol>}` (`Cluster.java:291-292`), which no `package*` skinparam
 * but the `group`-registered ones reaches, and `{..., <usymbol>, composite, title}` for the title
 * (`ClusterHeader.java:158-159`).
 */
function usymbolLooks(usymbol: string, tags: readonly string[], theme: Theme): GroupLooks {
  const size = packageTitleFontSize(theme);
  return {
    ...usymbolFrame(usymbol, tags, theme),
    roundCorner: PACKAGE_ROUND_CORNER,
    diagonalCorner: 0,
    shadowing: 0,
    minimumWidth: LEGACY_MINIMUM_WIDTH,
    title: titleOf(
      {
        family: theme.fontFamily,
        size,
        color: elementTitleFontColor(theme, usymbol, tags) ?? DEFAULT_GROUP_FONT_COLOR,
        styles: BOLD,
      },
      theme,
    ),
    stereo: {
      family: theme.fontFamily,
      size,
      color: elementStereoFontColor(theme, usymbol, tags) ?? DEFAULT_GROUP_FONT_COLOR,
      styles: ITALIC,
    },
  };
}

export function legacyClusterLooks(group: GroupSubject, theme: Theme): GroupLooks {
  const { usymbol, tags } = group;
  return usymbol === undefined || isFolderFamilyUSymbol(usymbol)
    ? folderLooks(group, theme)
    : usymbolLooks(usymbol, tags, theme);
}

/** `<style> package { BackgroundColor }`, then `skinparam packageBackgroundColor`, a gradient kept whole, then the class
 *  default (jar kacecu-90). */
function emptyPackageFill(theme: Theme): Paint {
  const pkg = theme.colors.elements?.package;
  if (pkg?.background !== undefined) return pkg.background;
  return pkg?.backgroundGradient ?? theme.colors.graph.packageBackground ?? theme.colors.graph.classBackground;
}

export function legacyEmptyPackageLooks(tags: readonly string[], theme: Theme): GroupLooks {
  const plainBorder = theme.colors.elements?.package?.border ?? theme.colors.graph.packageBorder ?? theme.colors.border;
  return {
    back: emptyPackageFill(theme),
    border: emptyPackageBorder(theme, tags, plainBorder),
    stroke: strokeOf(
      emptyPackageThickness(theme, tags, EMPTY_PACKAGE_STROKE_WIDTH),
      elementLineStyle(theme, [PACKAGE_SYMBOL], tags),
    ),
    roundCorner: PACKAGE_ROUND_CORNER,
    diagonalCorner: 0,
    shadowing: 0,
    minimumWidth: 0,
    title: packageTitle(tags, theme),
    stereo: {
      family: theme.fontFamily,
      size: PACKAGE_STEREOTYPE_FONT_SIZE,
      color: emptyPackageStereoFontColor(theme, tags),
      styles: ITALIC,
    },
  };
}

/** The caller theme's `MinimumWidth` of a cluster, which only this frontier's title has ever read off it (csq D4). */
export function callerFrontierFloor(ns: Namespace, theme: Theme): number {
  const legacy = resolveElementMinimumWidth(theme, ns.usymbol ?? PACKAGE_SYMBOL) ?? 0;
  return Math.ceil(styledNumber(ns.groupStyles?.cluster, 'MinimumWidth', theme, legacy));
}
