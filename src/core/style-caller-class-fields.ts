/**
 * PORT-ONLY, for #312: what a document's `<style>` blocks and skins say about class elements, as the `colors.graph`
 * fields the class engine's caller tier reads, when the caller's `Partial<Theme>` replaced `colors.elements`.
 *
 * That tier then answers every property from its theme expression (`style-caller-theme.ts#CallerTheme.elementsReplaced`),
 * so the document's own declarations have to stand in the theme for it, below the caller's fields. No other render
 * computes these: each class element reads its merged style (csq). Goes when #312 settles what a replaced
 * `colors.elements` means.
 *
 * The values follow the run order: a skinparam drops the fields an earlier `<style>` wrote for the same property, because
 * the later declaration wins by counter (`SkinParam.java:227-234`, `ValueImpl.java:51-55`). Only the keys of
 * `SUPERSEDED` do: the generic box's border has no skinparam field below it to fall to.
 */
import type { StyleMap } from './skinparam.js';
import { parseFontStyleFlags } from './skinparam-key-handlers-shared.js';
import {
  ARROW_SNAMES as ARROW,
  cascadeFontColorHex,
  cascadeHex,
  cascadeNumber,
  CLASS_SNAMES as CLASS,
} from './style-map-cascade-color.js';
import { cleanStereotypeToken, collectStyleTagNames, resolveStyleCascade } from './style-map-element.js';
import type { StyleSkinparamSegment } from './style-skinparam-segments.js';
import type { TagCascadeEntry } from './style-map-tag-cascade.js';
import { cleanForKeySlow } from './style/mindmap-style-builder.js';
import type { Theme } from './theme.js';

type Graph = Theme['colors']['graph'];
type Fields = { -readonly [K in keyof Graph]?: Graph[K] | undefined };
/** The fields of `Graph` that hold a `V`. */
type FieldOf<V> = { [K in keyof Graph]-?: V extends NonNullable<Graph[K]> ? K : never }[keyof Graph];
/** `T` with its `undefined` members left out. */
type Defined<T> = { [K in keyof T]?: Exclude<T[K], undefined> };

/** What a `<style>` run declares. */
interface Declared {
  readonly fields: Fields;
  /** A style's thickness stands: the readers look at `skinparam classBorderThickness` first, so it has to go (`:195`). */
  readonly dropsBorderThickness: boolean;
}

const HEADER = [...CLASS, 'header'];
const GENERIC = [...CLASS, 'generic'];
const QUALIFIED = [...CLASS, 'qualified'];
/** The kinds' own `spot<Kind>` declarations sit in the buckets the caller replaced. */
const SPOT = ['root', 'element', 'spot'];

const COLORS: readonly (readonly [FieldOf<string>, readonly string[], string])[] = [
  ['classCascadeBackground', CLASS, 'backgroundcolor'],
  ['classCascadeBorder', CLASS, 'linecolor'],
  ['classCascadeHyperlinkColor', CLASS, 'hyperlinkcolor'],
  ['classCascadeHeaderBackground', HEADER, 'backgroundcolor'],
  ['classCascadeHeaderHyperlinkColor', HEADER, 'hyperlinkcolor'],
  ['genericCascadeBackground', GENERIC, 'backgroundcolor'],
  ['genericCascadeBorder', GENERIC, 'linecolor'],
  ['classCascadeQualifiedBackground', QUALIFIED, 'backgroundcolor'],
  ['classCascadeQualifiedBorder', QUALIFIED, 'linecolor'],
  ['classCascadeArrowColor', ARROW, 'linecolor'],
  ['spotCascadeBackground', SPOT, 'backgroundcolor'],
  ['spotCascadeBorder', SPOT, 'linecolor'],
  ['spotCascadeFont', SPOT, 'fontcolor'],
];

const NUMBERS: readonly (readonly [FieldOf<number>, readonly string[], string])[] = [
  ['classCascadeLineThickness', CLASS, 'linethickness'],
  ['classCascadeMaximumWidth', CLASS, 'maximumwidth'],
  ['classCascadeHyperlinkUnderlineThickness', CLASS, 'hyperlinkunderlinethickness'],
  ['classCascadeHeaderMaximumWidth', HEADER, 'maximumwidth'],
  ['classCascadeHeaderHyperlinkUnderlineThickness', HEADER, 'hyperlinkunderlinethickness'],
];

/** A font size, which has to be above 0 to be drawn. */
const FONT_SIZES: typeof NUMBERS = [
  ['classCascadeFontSize', CLASS, 'fontsize'],
  ['classCascadeHeaderFontSize', HEADER, 'fontsize'],
];

/** `SName` of `VisibilityModifier.java:336-350`, as a selector spells it. */
const ICON_KINDS = ['public', 'private', 'protected', 'package', 'iemandatory'];

/** `--common-background` (`plantuml.skin:2`), the class box's own fill: what a conditional `FontColor` is resolved against. */
const SKIN_BACKGROUND = '#F1F1F1';

/** The fields a skinparam with this cleaned key supersedes (`FromSkinparamToStyle.java:151,183-196`). */
const SUPERSEDED: readonly (readonly [RegExp, readonly (keyof Graph)[]])[] = [
  [/arrowcolor/, ['classCascadeArrowColor']],
  [
    /^classbackgroundcolor$/,
    [
      'classCascadeBackground',
      'classCascadeHeaderBackground',
      'classCascadeQualifiedBackground',
      'genericCascadeBackground',
    ],
  ],
  [/^classbordercolor$/, ['classCascadeBorder', 'classCascadeQualifiedBorder']],
  [/^classfontsize$/, ['classCascadeHeaderFontSize']],
  [/^classfontstyle$/, ['classCascadeHeaderFontBold', 'classCascadeHeaderFontItalic']],
  [/^classfontcolor$/, ['classCascadeHeaderFontColor']],
  [/^classattributefontcolor$/, ['classCascadeFontColor']],
];

const defined = <T extends object>(value: T): Defined<T> =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Defined<T>;

/** One entry per `.tag` of the map, `read` with that tag; `undefined` when none has a value. */
function perTag<T extends object>(
  styleMap: StyleMap,
  read: (tag: string) => T,
): Record<string, Defined<T>> | undefined {
  const entries = [...collectStyleTagNames(styleMap)]
    .map((tag): [string, Defined<T>] => [cleanStereotypeToken(tag), defined(read(tag))])
    .filter(([, entry]) => Object.keys(entry).length > 0);
  return entries.length === 0 ? undefined : Object.fromEntries(entries);
}

const tagNumber = (
  styleMap: StyleMap,
  snames: readonly string[],
  property: string,
  tag: string,
): number | undefined => {
  const n = Number(resolveStyleCascade(styleMap, snames, property, [tag]) ?? Number.NaN);
  return Number.isFinite(n) ? n : undefined;
};

function classTag(styleMap: StyleMap, tag: string): { [K in keyof TagCascadeEntry]-?: TagCascadeEntry[K] | undefined } {
  const face = resolveStyleCascade(styleMap, CLASS, 'fontstyle', [tag]);
  const flags = face === undefined ? undefined : parseFontStyleFlags(face);
  return {
    background: cascadeHex(styleMap, CLASS, 'backgroundcolor', [tag]),
    border: cascadeHex(styleMap, CLASS, 'linecolor', [tag]),
    fontColor: cascadeHex(styleMap, CLASS, 'fontcolor', [tag]),
    hyperlinkColor: cascadeHex(styleMap, CLASS, 'hyperlinkcolor', [tag]),
    roundCorner: tagNumber(styleMap, CLASS, 'roundcorner', tag),
    fontBold: flags?.bold,
    fontItalic: flags?.italic,
  };
}

function iconColors(styleMap: StyleMap, property: string): Record<string, string> | undefined {
  const colors = defined(
    Object.fromEntries(ICON_KINDS.map((kind) => [kind, cascadeHex(styleMap, ['visibilityicon', kind], property)])),
  );
  return Object.keys(colors).length === 0 ? undefined : (colors as Record<string, string>);
}

function fontFields(styleMap: StyleMap, background: string): Fields {
  const face = resolveStyleCascade(styleMap, CLASS, 'fontstyle');
  const headerFace = resolveStyleCascade(styleMap, HEADER, 'fontstyle');
  const own = face === undefined ? undefined : parseFontStyleFlags(face);
  // The header inherits the class's face, so only its own is written.
  const header = headerFace === undefined || headerFace === face ? undefined : parseFontStyleFlags(headerFace);
  return {
    classCascadeFontColor: cascadeFontColorHex(styleMap, CLASS, background),
    classCascadeHeaderFontColor: cascadeFontColorHex(styleMap, HEADER, background),
    classCascadeFontBold: own?.bold,
    classCascadeFontItalic: own?.italic,
    classCascadeHeaderFontBold: header?.bold,
    classCascadeHeaderFontItalic: header?.italic,
  };
}

/** The one-value fields of one `<style>` run. */
function valueFields(styleMap: StyleMap): Fields {
  const read: Fields = {};
  for (const [field, snames, name] of COLORS) read[field] = cascadeHex(styleMap, snames, name);
  for (const [field, snames, name] of NUMBERS) read[field] = cascadeNumber(styleMap, snames, name);
  for (const [field, snames, name] of FONT_SIZES) {
    const size = cascadeNumber(styleMap, snames, name);
    if (size !== undefined && size > 0) read[field] = size;
  }
  return read;
}

function declaredBy(styleMap: StyleMap): Declared {
  const background = cascadeHex(styleMap, CLASS, 'backgroundcolor') ?? SKIN_BACKGROUND;
  const qualified = cascadeHex(styleMap, QUALIFIED, 'backgroundcolor') ?? background;
  const fields = defined<Fields>({
    ...valueFields(styleMap),
    ...fontFields(styleMap, background),
    classCascadeQualifiedFontColor: cascadeFontColorHex(styleMap, QUALIFIED, qualified),
    visibilityIconLineCascade: iconColors(styleMap, 'linecolor'),
    visibilityIconBackgroundCascade: iconColors(styleMap, 'backgroundcolor'),
    classTagCascade: perTag(styleMap, (tag) => classTag(styleMap, tag)),
    arrowTagCascade: perTag(styleMap, (tag) => ({
      color: cascadeHex(styleMap, ARROW, 'linecolor', [tag]),
      thickness: tagNumber(styleMap, ARROW, 'linethickness', tag),
    })),
  });
  return { fields, dropsBorderThickness: fields.classCascadeLineThickness !== undefined };
}

const afterStyle = (acc: Declared, own: Declared): Declared => ({
  fields: { ...acc.fields, ...own.fields },
  dropsBorderThickness: acc.dropsBorderThickness || own.dropsBorderThickness,
});

/** What a skinparam run leaves of `acc`. */
function afterSkinparams(acc: Declared, keys: Iterable<string>): Declared {
  const cleaned = [...keys].flatMap((key) => [...cleanForKeySlow(key)]);
  const dropped = SUPERSEDED.filter(([key]) => cleaned.some((name) => key.test(name))).flatMap(([, names]) => names);
  const fields = { ...acc.fields };
  for (const name of dropped) delete fields[name];
  return { fields, dropsBorderThickness: acc.dropsBorderThickness && !cleaned.includes('classborderthickness') };
}

/** `theme` with the class fields `segments` declare, in run order; `skinparam wrapWidth` stands below them. */
export function withClassFieldsForCaller(theme: Theme, segments: readonly StyleSkinparamSegment[]): Theme {
  const { fields, dropsBorderThickness } = segments.reduce<Declared>(
    (acc, segment) =>
      segment.kind === 'style'
        ? afterStyle(acc, declaredBy(segment.styleMap))
        : afterSkinparams(acc, segment.entries.keys()),
    { fields: {}, dropsBorderThickness: false },
  );
  const wrap = theme.wrapWidth;
  const widths = wrap === undefined ? {} : { classCascadeMaximumWidth: wrap, classCascadeHeaderMaximumWidth: wrap };
  const { classBorderThickness, ...own } = theme.colors.graph;
  const border = classBorderThickness === undefined || dropsBorderThickness ? {} : { classBorderThickness };
  return { ...theme, colors: { ...theme.colors, graph: { ...own, ...border, ...widths, ...defined(fields) } } };
}
