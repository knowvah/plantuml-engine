/**
 * A stereotyped activity box's ONE merged style (mission ubt, T1b, D3).
 *
 * `FtileBox.create` (`activitydiagram3/ftile/vertical/FtileBox.java:138-146`) builds
 * `getStyleQuery().withStereotype(stereotype).getMergedStyle(styleBuilder)` and the constructor reads every
 * property the box uses off it: colours, font configuration, padding, round corner, shadowing, wrap width, minimum width
 * (`:164-176`), and `drawU` its stroke (`:208`). `Stereogroup#buildStereotype` builds the stereotype from the WHOLE group
 * (`stereo/Stereogroup.java:~90-98`), so every label reaches `withStereotype`, which fans the signature out one label at a
 * time (`StyleQuery.java:95-107`).
 *
 * The resolver below is the style half of `FtileBox.create` for one box; `build-theme.ts` hangs it on
 * `graph.activity` under {@link BOX_STYLE_OF_KEY}, read through {@link activityBoxStyleOf}. The resolvers stay off the
 * public `ThemeGraphColorsB.activity` type so the bundled d.ts does not reach the style engine (sie T6a, ruling
 * 2026-11-28); a symbol key on the same object survives every `{ ...graph.activity }` copy the string key did.
 */
import type { Theme } from './theme.js';
import type { PreprocessorResult } from './preprocessor.js';
import { currentStyleBuilderOf } from './document-back-color.js';
import { builderAtPosition, lastDeclarationPosition } from './activity-box-builder-at.js';
import { StyleParsingException } from './style/parser/StyleParsingException.js';
import type { PName } from './style/PName.js';
import type { SName } from './style/SName.js';
import type { Style } from './style/Style.js';
import type { StyleBuilder } from './style/StyleBuilder.js';
import { StyleQueries } from './style/StyleQueries.js';
import { Stereotype } from './stereo/Stereotype.js';
import { ClockwiseTopRightBottomLeft } from './klimt/geom/ClockwiseTopRightBottomLeft.js';

/** `FtileBox.getStyleQuery`. @see FtileBox.java:97-99 */
const ACTIVITY_BOX_QUERY = StyleQueries.ACTIVITYDIAG_ACTIVITY;

/** The `PName`s `FtileBox` reads off its style (`FtileBox.java:164-176,208`), and the ones `getStroke` and
 *  `getFontConfiguration` read through (`LineStyle`, `FontWeight`, `HyperLinkColor`). */
const READ_BY_FTILE_BOX: readonly PName[] = [
  'LineColor',
  'BackGroundColor',
  'LineThickness',
  'LineStyle',
  'FontColor',
  'FontName',
  'FontSize',
  'FontStyle',
  'FontWeight',
  'HyperLinkColor',
  'HorizontalAlignment',
  'Padding',
  'RoundCorner',
  'Shadowing',
  'MaximumWidth',
  'MinimumWidth',
];

/**
 * `plantuml.skin:360`'s `activity { Padding 10 }`, the one value the flat readers hold for `FtileBox`'s
 * `style.getPadding()` (`FtileBox.java:170`; `activity-box-theme.ts#boxPadding`). They have no padding tier, so a merged
 * style whose padding differs (a theme's `root { Padding 6 }` declared after the skin: `ValueImpl.java:51-55`, later
 * counter wins) must reach the box as its style.
 */
const SKIN_BOX_PADDING = ClockwiseTopRightBottomLeft.same(10);

/** `plantuml.skin:6`'s `root { FontName SansSerif }`, the face the flat readers answer for (`activity-diamond-theme.ts`). */
const SKIN_FONT_NAME = 'SansSerif';

/**
 * Whether `style` names a face other than the skin's. A `<style> activity { FontName }` is no flat tier (only an
 * object-kind bucket takes `FontName`, `style-map-element.ts#collectObjectKindFont`), yet `FtileBox` reads its font
 * from the merged style (`FtileBox.java:164-176`), so such a box must reach the renderer as its style (aar-T6b).
 */
function fontNameOtherThanSkin(style: Style): boolean {
  return style.value('FontName').asString() !== SKIN_FONT_NAME;
}

/** Whether `style`'s padding is other than {@link SKIN_BOX_PADDING}. */
function paddingOtherThanSkin(style: Style): boolean {
  const padding = style.getPadding();
  const skin = SKIN_BOX_PADDING;
  return (
    padding.getTop() !== skin.getTop() ||
    padding.getRight() !== skin.getRight() ||
    padding.getBottom() !== skin.getBottom() ||
    padding.getLeft() !== skin.getLeft()
  );
}

/** The merged style of a box whose stereogroup holds `labels`, in `Stereogroup#getLabels` order. */
export type ActivityBoxStyleResolver = (labels: readonly string[]) => Style | undefined;

/** `Stereogroup#buildStereotype` over `labels`; `undefined` for none (`withStereotype`'s own "no change", :119-126). */
export function stereotypeOf(labels: readonly string[]): Stereotype | undefined {
  return labels.length === 0 ? undefined : Stereotype.build(labels.map((label) => `<<${label}>>`).join(''));
}

/** Whether `a` and `b` hold the same value for every `PName` in {@link READ_BY_FTILE_BOX}. */
function readsAlike(a: Style, b: Style): boolean {
  return READ_BY_FTILE_BOX.every((name) => a.value(name).asString() === b.value(name).asString());
}

/**
 * `FtileBox.create`'s style for a box with `labels`. `undefined` where the stereotype changes nothing the box reads (a
 * `<<save>>` with no `.save` class: the flat readers already hold that box's values and stay its reader).
 */
export function resolveActivityBoxStyle(builder: StyleBuilder, labels: readonly string[]): Style | undefined {
  const stereotype = stereotypeOf(labels);
  if (stereotype === undefined) {
    const plainMerged = builder.getMergedStyle(ACTIVITY_BOX_QUERY);
    return plainMerged !== undefined && (paddingOtherThanSkin(plainMerged) || fontNameOtherThanSkin(plainMerged))
      ? plainMerged
      : undefined;
  }
  const merged = builder.getMergedStyle(ACTIVITY_BOX_QUERY.withStereotype(stereotype));
  if (merged === undefined) return undefined;
  const plain = builder.getMergedStyle(ACTIVITY_BOX_QUERY);
  const flatReadsIt = !paddingOtherThanSkin(merged) && !fontNameOtherThanSkin(merged);
  return plain !== undefined && readsAlike(plain, merged) && flatReadsIt ? undefined : merged;
}

/** The document's builder, `null` for a `<style>` block the parser rejects. */
export function builderOf(pre: PreprocessorResult): StyleBuilder | null {
  try {
    return currentStyleBuilderOf(pre);
  } catch (e) {
    if (e instanceof StyleParsingException) return null;
    throw e;
  }
}

/** The box style of the command at `position`: {@link ActivityBoxStyleResolver} plus where the `:label;` stood. */
export type ActivityBoxStyleAtResolver = (labels: readonly string[], position: number | undefined) => Style | undefined;

const BOX_STYLE_AT_KEY: unique symbol = Symbol('activity.boxStyleAt');

type ThemeWithBoxStyleAt = Theme & { readonly [BOX_STYLE_AT_KEY]?: ActivityBoxStyleAtResolver };

/** Where {@link withActivityBoxStyle} keeps its {@link ActivityBoxStyleResolver} on `graph.activity`. */
const BOX_STYLE_OF_KEY: unique symbol = Symbol('activity.boxStyleOf');

/** Where {@link withActivityCompositeStyle} keeps its {@link ActivityCompositeStyleResolver} on `graph.activity`. */
const COMPOSITE_STYLE_OF_KEY: unique symbol = Symbol('activity.compositeStyleOf');

/** `graph.activity` with the two resolvers this module hangs on it. */
type ActivityWithResolvers = NonNullable<Theme['colors']['graph']['activity']> & {
  readonly [BOX_STYLE_OF_KEY]?: ActivityBoxStyleResolver;
  readonly [COMPOSITE_STYLE_OF_KEY]?: ActivityCompositeStyleResolver;
};

/** `theme` with `extra` added to `graph.activity`. */
function withActivityFields(theme: Theme, extra: Partial<ActivityWithResolvers>): Theme {
  const graph = theme.colors.graph;
  const activity: ActivityWithResolvers = { ...graph.activity, ...extra };
  return { ...theme, colors: { ...theme.colors, graph: { ...graph, activity } } };
}

/** The box resolver of {@link withActivityBoxStyle}, absent on a hand-built theme. */
export function activityBoxStyleOf(theme: Theme): ActivityBoxStyleResolver | undefined {
  return (theme.colors.graph.activity as ActivityWithResolvers | undefined)?.[BOX_STYLE_OF_KEY];
}

/** The group-frame resolver of {@link withActivityCompositeStyle}, absent on a hand-built theme. */
export function activityCompositeStyleOf(theme: Theme): ActivityCompositeStyleResolver | undefined {
  return (theme.colors.graph.activity as ActivityWithResolvers | undefined)?.[COMPOSITE_STYLE_OF_KEY];
}

/**
 * `FtileBox.create`'s style for a box built from `builder`, kept only where it reads other than the flat tiers (which
 * hold the final builder's plain `activity` style). `undefined` for none.
 */
function boxStyleFrom(builder: StyleBuilder, flat: Style | undefined, labels: readonly string[]): Style | undefined {
  const merged = builder.getMergedStyle(ACTIVITY_BOX_QUERY.withStereotype(stereotypeOf(labels)));
  if (merged === undefined) return undefined;
  return flat !== undefined && readsAlike(flat, merged) && !paddingOtherThanSkin(merged) ? undefined : merged;
}

/** `theme` with the box resolver ({@link activityBoxStyleOf}) set from `pre` (unchanged when a `<style>` block does not parse, as
 *  `activity-circle-style.ts#resolveActivityCircleStyle`). */
export function withActivityBoxStyle(theme: Theme, pre: PreprocessorResult): Theme {
  // Built on the first stereotyped box: a diagram with none pays nothing.
  let builder: StyleBuilder | null | undefined;
  const finalBuilder = (): StyleBuilder | null => (builder === undefined ? (builder = builderOf(pre)) : builder);
  const boxStyleOf: ActivityBoxStyleResolver = (labels) => {
    const final = finalBuilder();
    return final === null ? undefined : resolveActivityBoxStyle(final, labels);
  };
  // `ActivityDiagram3#addActivity` (`ActivityDiagram3.java:114-117`): the box keeps the builder current at its
  // command. A declaration after it does not reach the box (`FtileBox.java:144-150`).
  const lastDeclaration = lastDeclarationPosition(pre);
  const boxStyleAt: ActivityBoxStyleAtResolver = (labels, position) => {
    const final = finalBuilder();
    if (final === null) return undefined;
    if (position === undefined || lastDeclaration === undefined || lastDeclaration < position)
      return resolveActivityBoxStyle(final, labels);
    const at = builderAtPosition(pre, position);
    return at === null ? undefined : boxStyleFrom(at, final.getMergedStyle(ACTIVITY_BOX_QUERY), labels);
  };
  const withResolver = withActivityFields(theme, { [BOX_STYLE_OF_KEY]: boxStyleOf });
  return { ...withResolver, [BOX_STYLE_AT_KEY]: boxStyleAt } as ThemeWithBoxStyleAt;
}

/** The position-aware resolver of {@link withActivityBoxStyle}, absent on a hand-built theme. */
export function activityBoxStyleAtOf(theme: Theme): ActivityBoxStyleAtResolver | undefined {
  return (theme as ThemeWithBoxStyleAt)[BOX_STYLE_AT_KEY];
}

/** `FtileGroup.getStyleQuery(symbol)` (`FtileGroup.java:89-92`) over a USymbol's `getSNames()`
 *  (`USymbols.java:81,86,87,91`; `USymbolCard.java:56`). */
const COMPOSITE_SNAMES: Readonly<Record<string, SName>> = {
  group: 'group', // USymbols.java:81
  partition: 'partition', // USymbols.java:87
  package: 'package_', // USymbols.java:86
  rectangle: 'rectangle', // USymbols.java:91
  card: 'card', // USymbolCard.java:56
};

/** The merged `Style` of a group frame of `symbol` (`'group'`, `'partition'`, `'package'`, `'rectangle'` or `'card'`)
 *  with `stereotype`'s label, at the command's document line `position`. @see CommandPartition3.java:160-161 */
export type ActivityCompositeStyleResolver = (
  symbol: string,
  stereotype: string | undefined,
  position: number | undefined,
) => Style | undefined;

function compositeMerged(builder: StyleBuilder, symbol: string, stereotype: string | undefined): Style | undefined {
  const sname = COMPOSITE_SNAMES[symbol];
  if (sname === undefined) return undefined;
  // FtileGroup.java:86-88
  const query = StyleQueries.ACTIVITYDIAG.add(sname, 'composite');
  return builder.getMergedStyle(query.withStereotype(stereotypeOf(stereotype === undefined ? [] : [stereotype])));
}

/**
 * `CommandPartition3.executeArg`'s `stylePartition` (`CommandPartition3.java:160-161`):
 * `FtileGroup.getStyleQuery(symbol).withStereotype(stereotype).getMergedStyle(getCurrentStyleBuilder())`, the builder
 * current at the command's `position` (as {@link withActivityBoxStyle}'s `boxStyleAt`). Set as
 * {@link activityCompositeStyleOf} (pso D4), beside {@link activityBoxStyleOf}.
 */
export function withActivityCompositeStyle(theme: Theme, pre: PreprocessorResult): Theme {
  let builder: StyleBuilder | null | undefined;
  const finalBuilder = (): StyleBuilder | null => (builder === undefined ? (builder = builderOf(pre)) : builder);
  const lastDeclaration = lastDeclarationPosition(pre);
  const resolver: ActivityCompositeStyleResolver = (symbol, stereotype, position) => {
    const final = finalBuilder();
    if (final === null) return undefined;
    if (position === undefined || lastDeclaration === undefined || lastDeclaration < position)
      return compositeMerged(final, symbol, stereotype);
    const at = builderAtPosition(pre, position);
    return at === null ? undefined : compositeMerged(at, symbol, stereotype);
  };
  return withActivityFields(theme, { [COMPOSITE_STYLE_OF_KEY]: resolver });
}
