/**
 * What a class diagram's group is measured and drawn with (csq T11), in the layout's units: the values
 * `Cluster#drawFrameAndHeader`, `ClusterHeader` and `EntityImageEmptyPackage`'s constructor read from their merged styles
 * (`class-group-style.ts`), under the group's own colours. Computed at layout and carried on the geometry, so the sizer
 * and the renderer read one answer.
 *
 * The corners and the wrap width have come from the styles since c4dd, whatever the caller's theme says, and keep doing
 * so. Every other read moved off the theme in csq, so it goes through the caller tier (D4).
 *
 * Upstream: `svek/Cluster.java:273-276,352-405`, `svek/ClusterHeader.java:117-143,182-220`,
 * `svek/image/EntityImageEmptyPackage.java:94-143`.
 */
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import type { FontConfiguration } from '../../core/klimt/shape/UText.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import { parseColor, type Paint } from '../../core/paint.js';
import { skinParamColorHex, type SkinParamFont } from '../../core/skin/SkinParamFont.js';
import { hasReplacedElements } from '../../core/style-caller-theme.js';
import { callerFont, callerStroke, callerValue } from '../../core/style-caller-tier.js';
import { styleFont } from '../../core/style/style-reads.js';
import type { StyledQuery } from '../../core/style/StyledQuery.js';
import { strokeForStyle } from '../../core/svek/svek-edge-stroke.js';
import type { Theme } from '../../core/theme.js';
import type { Classifier, Namespace } from './ast.js';
import type { DeclarationColors } from './class-declaration-extractors.js';
import { parseDeclarationColors } from './class-declaration-extractors.js';
import { resolveBareOrBackColor } from '../../core/color-override.js';
import { legacyClusterLooks, legacyEmptyPackageLooks } from './class-group-legacy.js';
import type { EmptyPackageStyles, GroupStyles } from './class-group-style.js';
import type { GroupTitle } from './class-group-title.js';
import { styledNumber, styledPaint } from './class-image-style.js';
import { groupBorderColor, groupTitleColor, packageFillValue } from './class-namespace-colors.js';
import type { ScaledTheme } from './class-scale-geo.js';
import { splitStereotypeStyleTags } from './class-stereotype.js';
import type { NamespaceGeo } from './layout.js';

export interface GroupLooks {
  readonly back: Paint;
  readonly border: Paint;
  readonly stroke: UStroke;
  /** `RoundCorner`, 0 for a cluster under `strictuml` (`Cluster.java:371-372`). */
  readonly roundCorner: number;
  readonly diagonalCorner: number;
  readonly shadowing: number;
  /** `Cluster#getTitleAndAttributeWidth`'s floor (`Cluster.java:273-276`). */
  readonly minimumWidth: number;
  readonly title: GroupTitle;
  readonly stereo: FontConfiguration;
}

/** What a group and its geometry both carry. `tags` are its style-matching stereotype labels (the theme's own tiers). */
export interface GroupSubject {
  readonly usymbol?: string | undefined;
  readonly color?: string | undefined;
  readonly colors?: DeclarationColors | undefined;
  readonly tags: readonly string[];
}

/** The group's own `#back;line:x;text:y;line.dashed` over its styles (`Cluster.java:357-361,410-414,752-759`,
 *  `ClusterHeader.java:122-123`, `EntityImageEmptyPackage.java:102-112`). */
function withOwnColors(looks: GroupLooks, own: Pick<GroupSubject, 'color' | 'colors'>): GroupLooks {
  const back = own.color === undefined ? looks.back : parseColor(own.color);
  const lineStyle = own.colors?.lineStyle;
  const text = own.colors?.text;
  const { hColor: _hColor, ...plain } = looks.title.font;
  const colored = own.colors === undefined ? {} : { colors: own.colors };
  const font = text === undefined ? looks.title.font : { ...plain, color: groupTitleColor(colored, '') };
  return {
    ...looks,
    back: packageFillValue(back),
    border: groupBorderColor(colored, looks.border),
    stroke: lineStyle === undefined ? looks.stroke : strokeForStyle(lineStyle),
    title: { ...looks.title, font },
  };
}

function frameOf(styled: StyledQuery, theme: Theme, legacy: GroupLooks): Omit<GroupLooks, 'title' | 'stereo'> {
  return {
    back: styledPaint(styled, 'BackGroundColor', theme, legacy.back),
    border: styledPaint(styled, 'LineColor', theme, legacy.border),
    stroke: callerStroke({ theme, ...styled }, legacy.stroke),
    roundCorner: styled.style.value('RoundCorner').asDouble(),
    diagonalCorner: styled.style.value('DiagonalCorner').asDouble(),
    shadowing: callerValue({ theme, ...styled }, 'Shadowing', legacy.shadowing, styled.style.getShadowing()),
    minimumWidth: styledNumber(styled, 'MinimumWidth', theme, legacy.minimumWidth),
  };
}

function titleOf(styled: StyledQuery, theme: Theme, legacy: GroupTitle): GroupTitle {
  const read = { theme, ...styled };
  const alignment = styled.style.getHorizontalAlignment() ?? HorizontalAlignment.LEFT;
  return {
    font: callerFont(read, legacy.font, styleFont(styled.style)),
    alignment: callerValue(read, 'HorizontalAlignment', legacy.alignment, alignment),
    wrapWidth: styled.style.wrapWidth().getMaxWidth(),
    sprites: legacy.sprites,
  };
}

/** A drawn cluster's looks. */
export function clusterLooks(group: GroupSubject, theme: Theme, styles: GroupStyles | undefined): GroupLooks {
  const legacy = legacyClusterLooks(group, theme);
  const looks: GroupLooks =
    styles === undefined
      ? legacy
      : {
          ...frameOf(styles.cluster, theme, legacy),
          title: titleOf(styles.title, theme, legacy.title),
          stereo: callerFont({ theme, ...styles.stereo }, legacy.stereo, styleFont(styles.stereo.style)),
        };
  return withOwnColors({ ...looks, roundCorner: theme.strictUml === true ? 0 : looks.roundCorner }, group);
}

/** {@link clusterLooks} of a namespace record. */
export function namespaceLooks(
  ns: Pick<Namespace, 'usymbol' | 'color' | 'colors' | 'stereotype' | 'groupStyles'>,
  theme: Theme,
): GroupLooks {
  const tags = ns.stereotype === undefined ? [] : splitStereotypeStyleTags(ns.stereotype);
  return clusterLooks({ usymbol: ns.usymbol, color: ns.color, colors: ns.colors, tags }, theme, ns.groupStyles);
}

/**
 * The looks of the leaf an empty group mutes to. Its corner is not zeroed under `strictuml`
 * (`EntityImageEmptyPackage.java:108`), and its stereotype font is a skinparam read, not a style's (`:131`).
 */
export function emptyPackageLooks(
  leaf: Pick<Classifier, 'color' | 'emptyPackageStyles'>,
  tags: readonly string[],
  theme: Theme,
): GroupLooks {
  const own = { color: resolveBareOrBackColor(leaf.color), colors: parseDeclarationColors(leaf.color) };
  return emptyLeafLooks(leaf.emptyPackageStyles, own, tags, theme);
}

/** What the document's skinparam lines name, over the theme's answer. A caller that replaced `colors.elements` keeps the
 *  colour it set there, as every other read does (`style-caller-theme.ts`, #312). */
function skinFontOver(font: SkinParamFont, legacy: FontConfiguration, theme: Theme): FontConfiguration {
  const { color, ...named } = font;
  if (color === undefined || hasReplacedElements(theme)) return { ...legacy, ...named };
  const { hColor: _hColor, ...plain } = legacy;
  return { ...plain, ...named, color: skinParamColorHex(color) };
}

function emptyLeafLooks(
  styles: EmptyPackageStyles | undefined,
  own: Pick<GroupSubject, 'color' | 'colors'>,
  tags: readonly string[],
  theme: Theme,
): GroupLooks {
  const legacy = legacyEmptyPackageLooks(tags, theme);
  const looks: GroupLooks =
    styles === undefined
      ? legacy
      : {
          ...frameOf(styles.box, theme, legacy),
          title: titleOf(styles.box, theme, legacy.title),
          stereo: skinFontOver(styles.stereo, legacy.stereo, theme),
        };
  return withOwnColors(looks, own);
}

/** The looks at document scale `k`: a string draw multiplies each number itself (`SvgGraphics.java:467-474`). */
export function scaleGroupLooks(looks: GroupLooks, k: number): GroupLooks {
  if (k === 1) return looks;
  const { title, stereo, stroke } = looks;
  return {
    ...looks,
    stroke: new UStroke(stroke.getDashVisible() * k, stroke.getDashSpace() * k, stroke.getThickness() * k),
    roundCorner: looks.roundCorner * k,
    diagonalCorner: looks.diagonalCorner * k,
    title: { ...title, font: { ...title.font, size: title.font.size * k }, wrapWidth: title.wrapWidth * k },
    stereo: { ...stereo, size: stereo.size * k },
  };
}

/** The theme before `class-scale-geo.ts#scaleClassTheme`. */
function unscaledTheme(theme: ScaledTheme): Theme {
  return theme.scaleK === 1 ? theme : { ...theme, fontSize: theme.fontSize / theme.scaleK };
}

/** The looks a cluster's geometry carries, in the layout's units; hand-built geometry asks the theme. */
export function clusterGeoLooks(geo: NamespaceGeo, theme: ScaledTheme): GroupLooks {
  return geo.looks ?? clusterLooks({ ...geo, tags: geo.stereotypeTags ?? [] }, unscaledTheme(theme), undefined);
}

/** {@link clusterGeoLooks} at the document's scale. */
export function drawnClusterLooks(geo: NamespaceGeo, theme: ScaledTheme): GroupLooks {
  return scaleGroupLooks(clusterGeoLooks(geo, theme), theme.scaleK);
}

/** The looks an empty package leaf is drawn with, at the document's scale. */
export function drawnEmptyPackageLooks(
  looks: GroupLooks | undefined,
  leaf: { readonly colors: Pick<NamespaceGeo, 'color' | 'colors'>; readonly tags: readonly string[] },
  theme: ScaledTheme,
): GroupLooks {
  const own = looks ?? emptyLeafLooks(undefined, leaf.colors, leaf.tags, unscaledTheme(theme));
  return scaleGroupLooks(own, theme.scaleK);
}
