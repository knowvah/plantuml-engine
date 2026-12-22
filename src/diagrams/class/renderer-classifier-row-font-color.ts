/**
 * `classifierCascadeFontColor` and its own cascade/tier helpers -- split out
 * of `renderer-classifier-rows.ts` purely to keep that file under this
 * project's 500-line cap (T26; mirrors that file's own pre-existing
 * `renderer-classifier-header-split.ts`/`renderer-classifier-colors.ts`
 * split precedent). Pure move, zero behavior change.
 */
import type { ClassifierGeo } from './layout.js';
import type { Theme } from '../../core/theme.js';
import { CLASS_STEREOTYPE_BUCKET, OBJECT_STEREOTYPE_BUCKET } from '../../core/legacy-stereotype-font.js';
import { styledFontColor } from './class-image-fonts.js';
import { relativePaint } from './class-image-style.js';
import { objectFontColor } from './class-object-value.js';
import { isObjectKind } from './object-kind-style.js';
import { STEREOTYPE_FONT_DEFAULTS } from './class-stereotype-style.js';
import { legacyTagEntry } from './class-tag-legacy.js';
import {
  resolveElementFont,
  resolveElementHeaderFont,
  resolveClassFontColorByStereo,
  classifierFill,
} from './renderer-classifier-colors.js';
import { CLASS_BUCKET, CLASS_HEADER_BUCKET } from './renderer-classifier-scoped-colors.js';
import { resolveClassHeaderFill } from './renderer-classifier-header-split.js';
import { adjustColorForBackground } from '../../core/klimt/color/background-relative-color.js';
import { resolveColorToSvgHex } from '../../core/klimt/color/HColorSet.js';

/** The terminal `classCascade(Header)FontColor ?? classCascadeFontColor ??
 *  '#000000'` tier, shared verbatim by both the object/map/json and class
 *  branches below -- factored out so neither branch re-states it (keeps
 *  both, and their caller, under the per-function CCN cap). */
function terminalCascadeFontColor(theme: Theme, isHeader: boolean): string {
  return (
    (isHeader
      ? (theme.colors.graph.classCascadeHeaderFontColor ?? theme.colors.graph.classCascadeFontColor)
      : theme.colors.graph.classCascadeFontColor) ?? '#000000'
  );
}

/**
 * dss T3b: the terminal text colour of an `object`/`map`/`json` row. Their signature holds neither `classDiagram` nor
 * `class_` (`EntityImageObject.java:123-124`), so `classCascade(Header)FontColor` must not reach it; the skin
 * default is the root `FontColor` (`theme.colors.text`, which `root`/`element` declarations and `skinparam
 * defaultFontColor` set).
 */
function objectDefaultFontColor(theme: Theme): string {
  return theme.colors.text;
}

/**
 * dss T3b: whether `row` is a stereotype label. A class's are the header rows before its name row, which its caller
 * flags; an `object`/`map`/`json` header is not split by `headerRowCount`, so its label rows carry the flag
 * themselves (`class-object-map-header.ts#buildStereoHeaderRows`).
 */
export function isStereotypeLabelRow(row: { readonly stereotypeLabel?: true }, flagged: boolean): boolean {
  return flagged || row.stereotypeLabel === true;
}

/**
 * A stereotype LABEL row is drawn in its `stereotype` style's colour (`class-stereotype-style.ts`; upstream
 * 53fba993513, e7e3d8063b5), the skin's black when nothing restyles it. Without a style builder (a render with no
 * services) the geo has no `stereotypeFont`, and the pre-1.2026.11 legacy chain answers: `legacy-stereotype-font.ts`'s
 * two buckets, absent, the `FontParam` default.
 * @see EntityImageClassHeader.java:83-87,133-136, EntityImageObject.java:103-107,122-126 (upstream a720bdd)
 */
export function stereotypeLabelFontColor(geo: ClassifierGeo, theme: Theme): string {
  if (geo.stereotypeFont !== undefined) return geo.stereotypeFont.font ?? STEREOTYPE_FONT_DEFAULTS.color;
  const bucket = isObjectKind(geo.kind) ? OBJECT_STEREOTYPE_BUCKET : CLASS_STEREOTYPE_BUCKET;
  const font = theme.colors.elements?.[bucket]?.font;
  return typeof font === 'string' ? font : DEFAULT_STEREOTYPE_FONT_COLOR;
}

/** `FontParam.CLASS_STEREOTYPE` / `OBJECT_STEREOTYPE`'s `defaultColor`, black (`klimt/font/FontParam.java:45,59,61`, `FontParamConstant.COLOR`). */
const DEFAULT_STEREOTYPE_FONT_COLOR = '#000000';

/** G3/O4: the object/map/json branch of {@link classifierCascadeFontColor}: the leaf's own merged style, whose
 *  signature has no `class` token (`EntityImageObject`/`Map`/`Json#getStyleQuery`), so a class-only `.tagname` rule
 *  never applies; for the NAME row only, the merged header style over it (`getStyleHeader()`). The theme's
 *  `elements[kind]` bucket and its root default answer for a caller theme and a hand-built geometry
 *  (`class-object-value.ts#objectValue`). */
function objectFamilyCascadeFontColor(
  geo: ClassifierGeo,
  theme: Theme,
  isHeader: boolean,
  isStereoLabelRow: boolean,
): string {
  const nameRow = isHeader && !isStereoLabelRow;
  const body = objectFontColor(geo.objectStyles?.style, theme, {
    bucket: resolveElementFont(theme, geo.kind),
    root: objectDefaultFontColor(theme),
  });
  if (!nameRow) return body;
  const flat = { bucket: resolveElementHeaderFont(theme, geo.kind), root: body };
  return objectFontColor(geo.objectStyles?.styleHeader, theme, flat);
}

/**
 * G2 N37: the `.tagname` sub-selector cascade wins over the plain ancestor
 * cascade for BOTH the name row AND member rows uniformly -- but NEVER a
 * stereotype label row (`isStereoLabelRow`'s own doc comment on
 * `renderRowText`'s own parameter). Split out purely to keep {@link
 * classCascadeFontColorTiers}'s own CCN under this project's complexity
 * cap (T26); pure move, no behavior change.
 */
function tagCascadeFontColor(geo: ClassifierGeo, theme: Theme, isStereoLabelRow: boolean): string | undefined {
  return isStereoLabelRow ? undefined : legacyTagEntry(theme, geo.stereotypeLabels)?.fontColor;
}

/**
 * cdd2-T8 (S-13/S-3): the two NAME-ROW-ONLY tiers -- `classFontColor
 * <<stereo>>` then `automatic` -- both gated identically (`isHeader &&
 * !isStereoLabelRow`, mirroring `classFontColor`'s own header-only
 * skinparam bridge, `skinparam-theme-builder.ts:111`'s
 * `classCascadeHeaderFontColor` mapping: never a member row or a
 * stereotype label row). Split out purely to keep {@link
 * classCascadeFontColorTiers}'s own CCN under this project's complexity
 * cap (T26); pure move, no behavior change.
 */
function headerOnlyCascadeFontColorTiers(
  geo: ClassifierGeo,
  theme: Theme,
  isHeader: boolean,
  isStereoLabelRow: boolean,
): string | undefined {
  if (!isHeader || isStereoLabelRow) return undefined;
  return resolveClassFontColorByStereo(theme, geo.stereotypeLabels) ?? resolveRelativeFontColor(geo, theme);
}

/**
 * The `.tagname` cascade -> `classFontColor<<stereo>>` -> `automatic` tier
 * chain {@link classifierCascadeFontColor}'s CLASS branch falls through --
 * split out purely to keep that function's own CCN under this project's
 * complexity cap (T26). Pure move of the pre-existing three-tier chain; no
 * behavior change.
 */
function classCascadeFontColorTiers(
  geo: ClassifierGeo,
  theme: Theme,
  isHeader: boolean,
  isStereoLabelRow: boolean,
): string | undefined {
  return (
    tagCascadeFontColor(geo, theme, isStereoLabelRow) ??
    headerOnlyCascadeFontColorTiers(geo, theme, isHeader, isStereoLabelRow)
  );
}

/**
 * The cascade/default fallback chain `renderRowText` falls to when the
 * classifier has no inline `#text:color` override -- split out purely to
 * keep that already-near-cap function's own CCN from growing (cdd-T19,
 * A3 M1 text half added one more tier above this one). Pure move of the
 * PRE-EXISTING ternary; no behavior change.
 */
export function classifierCascadeFontColor(
  geo: ClassifierGeo,
  theme: Theme,
  isHeader: boolean,
  isStereoLabelRow: boolean,
): string {
  const ofObject = isObjectKind(geo.kind);
  // An object's header is drawn on its body's fill (`EntityImageObject.java:191,212`).
  if (isStereoLabelRow) return relativeFontColor(geo, theme, stereotypeLabelFontColor(geo, theme), !ofObject);
  if (ofObject)
    return relativeFontColor(geo, theme, objectFamilyCascadeFontColor(geo, theme, isHeader, isStereoLabelRow), false);
  const fallback = styledRelativeFontColor(geo, theme, isHeader) ?? legacyClassFontColor(geo, theme, isHeader);
  return styledFontColor(geo.classStyles, isHeader, theme, fallback);
}

/** What the caller tier answers for a class's name or member row (csq D4). */
function legacyClassFontColor(geo: ClassifierGeo, theme: Theme, isHeader: boolean): string {
  return (
    classCascadeFontColorTiers(geo, theme, isHeader, false) ??
    classScopedFontColor(theme, isHeader) ??
    terminalCascadeFontColor(theme, isHeader)
  );
}

/**
 * dss T3b (D2): the style engine's merged `FontColor` for the class signature, `elements['class']` for a member row
 * and `elements['class.header']` for the name row (`EntityImageClassHeader.java:79-80`; a header bucket the engine
 * left out had no declaration of its own, so it reads the class's). It follows the declaration order the flat
 * `classCascade*FontColor` cannot see: `skinparam classFontColor` after `root { FontColor }` is the skinparam's
 * (`class__x-theme-gradient`, jar `#F8F9FA`).
 */
function classScopedFontColor(theme: Theme, isHeader: boolean): string | undefined {
  const elements = theme.colors.elements;
  const font = (isHeader ? elements?.[CLASS_HEADER_BUCKET]?.font : undefined) ?? elements?.[CLASS_BUCKET]?.font;
  return typeof font === 'string' ? resolveColorToSvgHex(font) : undefined;
}

/**
 * cdd2-T8 (S-13): `skinparam classFontColor automatic` (or `?light:dark`) -- resolves
 * the colour against the NAME row's own local background (the header
 * fill if header-split applies, else the plain body fill -- the SAME
 * background `renderer-classifier-header-split.ts#resolveClassHeaderFill`/
 * `renderer-classifier-colors.ts#classifierFill` already compute for the
 * box's OWN paint, reused here rather than re-derived). `undefined` when
 * `classFontColorRelative` is unset (the common case -- falls through to
 * {@link terminalCascadeFontColor}'s existing chain); a gradient background
 * counts as its first colour. Only ever called for the NAME row (`isHeader &&
 * !isStereoLabelRow`, mirroring `classFontColor`'s own header-only skinparam
 * bridge).
 */
function resolveRelativeFontColor(geo: ClassifierGeo, theme: Theme): string | undefined {
  const raw = theme.colors.graph.classFontColorRelative;
  return raw === undefined ? undefined : relativeFontColor(geo, theme, raw, true);
}

/** The merged style's `FontColor` where it depends on the fill the text lands on; `undefined` for any other colour. */
function styledRelativeFontColor(geo: ClassifierGeo, theme: Theme, isHeader: boolean): string | undefined {
  const own = isHeader ? geo.classStyles?.styleName : geo.classStyles?.style;
  const raw = relativePaint(own?.style, 'FontColor');
  return raw === undefined ? undefined : relativeFontColor(geo, theme, raw, isHeader);
}

/** `raw` on the fill its text lands on: the header's for a name, else the body's. */
function relativeFontColor(geo: ClassifierGeo, theme: Theme, raw: string, isHeader: boolean): string {
  const bodyFill = classifierFill(geo, theme);
  const fill = (isHeader ? resolveClassHeaderFill(geo, bodyFill, theme) : undefined) ?? bodyFill;
  return adjustColorForBackground(raw, fill, theme.colors.background);
}
