/**
 * The classifier header's stacked rows: `<<stereotype>>` labels above the name, then the name line(s).
 *
 * Split out of class-layout-header-geo.ts, a pure move, to keep that file under the 500-line cap; see its header for
 * the derivation.
 */

import type { ClassifierGeo } from './layout.js';
import { buildStereoRows, buildHeaderRows } from './class-stereotype.js';
import { attachHeaderVisibilityIcon } from './class-header-visibility-geo.js';
import type { ClassFontSpecs } from './class-layout-generic-classifier-types.js';
import type { CommonHeaderFields, HeaderGeoBundle, StereoGeoOptions } from './class-layout-header-geo.js';

/** The header's left/right slack (`computeHeaderSlack`), which both row builders offset by. */
export interface HeaderSlack {
  readonly h1: number;
  readonly h2: number;
}

/**
 * Builds the stacked `<<stereotype>>` label row(s) above the classifier
 * name. Split out of `measureGenericClassifier` purely to keep that
 * function's NLOC/CCN under the project's per-function caps -- see that
 * function's own doc comment for the upstream derivation.
 */
function buildStereoRowsGeo(
  fonts: ClassFontSpecs,
  headerGeo: HeaderGeoBundle,
  slack: HeaderSlack,
  options: StereoGeoOptions,
) {
  const { guillemet, stereoFont } = options;
  const { headerNameGeo, stereoGeo } = headerGeo;
  const { h1, h2 } = slack;
  return buildStereoRows({
    labels: stereoGeo.stereoLabels,
    labelWidths: stereoGeo.stereoLabelWidths,
    fontFamily: stereoFont.family,
    circleWidth: stereoGeo.circleWidth,
    widthStereoAndName: stereoGeo.widthStereoAndName,
    blockDim: stereoGeo.blockDim,
    h1,
    h2,
    headerRowHeight: stereoGeo.headerRowHeight,
    // R2c/A2s R2i: the SAME summed per-line name-block height
    // `computeHeaderDimsGeo`'s headerRowHeight term uses -- keeps the
    // stereo/name vertical split consistent with the row height.
    nameLineHeight: headerNameGeo.nameBlockHeight,
    stereoBaselineOffset: stereoGeo.stereoBaselineOffset,
    guillemet,
    fontSize: stereoFont.size,
    bold: stereoFont.bold,
    italic: stereoFont.italic,
  });
}

/**
 * Builds the classifier NAME row(s) below the stereo block. Split out of
 * `measureGenericClassifier` purely to keep that function's NLOC/CCN under
 * the project's per-function caps -- see that function's own doc comment
 * for the upstream derivation.
 */
function buildHeaderNameRowsGeo(
  fonts: ClassFontSpecs,
  headerGeo: HeaderGeoBundle,
  slack: HeaderSlack,
  nameTop: number,
  options: StereoGeoOptions,
) {
  const { badgeRadius } = options;
  const { header: headerFont } = fonts;
  const { headerNameGeo, stereoGeo } = headerGeo;
  // G2 N64 item 45: `headerRowCount` now also grows for a multi-line NAME
  // (not just stacked stereotype rows) -- `nameRowCount` tells
  // `renderer-classifier-box.ts#buildHeaderPrimitive` how many of the
  // TRAILING header rows are name lines. A2s R2i: rows carry the DISPLAY
  // text (markup consumed, escapes/emoji decoded); widths stay the atom-
  // measured values, so a mono/emoji header renders at the correct width.
  // cdd5-T4b: text right of the visibility block, CENTER-offset in the merge.
  const rows = buildHeaderRows({
    header: headerNameGeo.header,
    lines: headerNameGeo.headerDisplayLines,
    lineWidths: headerNameGeo.headerLineWidths,
    align: headerNameGeo.headerAlign,
    circleWidth: stereoGeo.circleWidth + (headerNameGeo.visibilityBlock?.width ?? 0),
    widthStereoAndName: stereoGeo.widthStereoAndName,
    nameWidth: headerNameGeo.nameWidth,
    h1: slack.h1,
    h2: slack.h2,
    nameTop: nameTop + headerNameGeo.nameTextDy,
    baselineOffset: stereoGeo.headerBaselineOffset,
    fontSpec: headerFont,
    headerTextWidth: headerNameGeo.headerTextWidth,
    badgeRadius,
    blankLineRenderWidth: headerNameGeo.blankLineRenderWidth,
    lineAtoms: headerNameGeo.headerLineAtoms,
    lineHeights: headerNameGeo.headerLineHeights,
    lineRender: headerNameGeo.headerLineRender,
  });
  return attachHeaderVisibilityIcon(rows, headerNameGeo, nameTop);
}

/** Thin composition of {@link buildStereoRowsGeo} + {@link
 *  buildHeaderNameRowsGeo} -- kept as a single call site for
 *  `measureGenericClassifier` while each half stays under the project's
 *  per-function NLOC cap. */
export function buildStereoAndHeaderRowsGeo(
  fonts: ClassFontSpecs,
  headerGeo: HeaderGeoBundle,
  slack: HeaderSlack,
  options: StereoGeoOptions,
) {
  const { rows: stereoRows, nameTop } = buildStereoRowsGeo(fonts, headerGeo, slack, options);
  const headerRows = buildHeaderNameRowsGeo(fonts, headerGeo, slack, nameTop, options);
  const totalHeaderRows = stereoRows.length + headerRows.length;
  const headerRowCountField: CommonHeaderFields = totalHeaderRows > 1 ? { headerRowCount: totalHeaderRows } : {};
  const nameRowCountField: CommonHeaderFields = headerRows.length > 1 ? { nameRowCount: headerRows.length } : {};
  return { rows: [...stereoRows, ...headerRows] as ClassifierGeo['rows'], headerRowCountField, nameRowCountField };
}
