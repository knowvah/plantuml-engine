/**
 * What `CommandCreateState`, `CommandCreatePackageState` and `CommandCreatePackage2` write alike: the url, the colours,
 * the shared words of their explanations, and the record of the written tokens (clst D4).
 */
import type { Colors } from '../../../core/abel/Colors.js';
import { ColorType } from '../../../core/abel/ColorType.js';
import type { Entity } from '../../../core/abel/Entity.js';
import { ColorParser } from '../../../core/klimt/color/ColorParser.js';
import type { IRegex } from '../../../core/regex/IRegex.js';
import { RegexConcat } from '../../../core/regex/RegexConcat.js';
import { RegexLeaf } from '../../../core/regex/RegexLeaf.js';
import { RegexOptional } from '../../../core/regex/RegexOptional.js';
import { RegexOr } from '../../../core/regex/RegexOr.js';
import type { RegexResult } from '../../../core/regex/RegexResult.js';
import { eventuallyRemoveStartingAndEndingDoubleQuote } from '../../../core/url/Url.js';
import { URL_KEY, UrlBuilder } from '../../../core/url/UrlBuilder.js';
import { UrlMode } from '../../../core/url/UrlMode.js';
import type { State } from '../ast.js';
import type { StateDiagram } from '../StateDiagram.js';
import { type StateRecords, setOrDelete, stateRecordOf } from '../state-records.js';

/** The `topurl` skin parameter. @see CommandCreateState.java:213 */
const TOP_URL_KEY = 'topurl';
/** The group `Stereogroup.optionalStereogroup` names. @see Stereogroup.java:77-78 */
export const STEREOGROUP_KEY = 'STEREOGROUP';
/** The first `<<label>>` of a written stereogroup, untrimmed. */
const FIRST_LABEL = /<<([^<>]+)>>/;

/** @see CommandCreateState.java:123-125 */
export function color(): ColorParser {
  return ColorParser.simpleColor(ColorType.BACK);
}

/** `##[style]colour`: group 0 the style, group 1 the colour. @see CommandCreateState.java:113 */
export function lineColor(): IRegex {
  return new RegexOptional(new RegexLeaf(2, 'LINECOLOR', '##(?:\\[(dotted|dashed|bold)\\])?(\\w+)?'));
}

/** @see CommandCreatePackageState.java:119-124 */
export function getNotNull(arg: RegexResult, v1: string, v2: string): string | undefined {
  return arg.get(v1, 0) ?? arg.get(v2, 0);
}

/** @see CommandCreateState.java:211-216, CommandCreatePackageState.java:184-189, CommandCreatePackage2.java:173-178 */
export function addUrl(diagram: StateDiagram, entity: Entity, arg: RegexResult): void {
  const urlString = arg.get(URL_KEY, 0);
  if (urlString === undefined) return;
  const urlBuilder = new UrlBuilder(diagram.getSkinParam().getValue(TOP_URL_KEY), UrlMode.STRICT);
  // `UrlBuilder.OPTIONAL` matched the pattern `getUrl` applies, so there is one.
  const url = urlBuilder.getUrl(urlString);
  if (url !== null) entity.addUrl(url);
}

/** The `#colour` spec, then the `##` colour and stroke. May throw `NoSuchColorException`. @see CommandCreateState.java:220-228 */
export function writtenColors(diagram: StateDiagram, arg: RegexResult): Colors {
  const colorSet = diagram.getSkinParam().getIHtmlColorSet();
  let colors = color().getColor(arg.getLazzy('COLOR', 0), colorSet);
  const s = arg.get('LINECOLOR', 1);
  if (s !== undefined) colors = colors.add(ColorType.LINE, colorSet.getColor(s));

  const style = arg.get('LINECOLOR', 0);
  if (style !== undefined) colors = colors.addLegacyStroke(style);
  return colors;
}

/** `, with a URL link`, `, background color …`, `, line color …`, `, line style …`. @see CommandCreateState.java:158-169 */
export function attributesClause(arg: RegexResult): string {
  const back = arg.get('COLOR', 0);
  const line = arg.get('LINECOLOR', 1);
  const style = arg.get('LINECOLOR', 0);
  return (
    (arg.get(URL_KEY, 0) === undefined ? '' : ', with a URL link') +
    (back === undefined ? '' : `, background color ${back}`) +
    (line === undefined ? '' : `, line color ${line}`) +
    (style === undefined ? '' : `, line style ${style}`)
  );
}

/** `, tagged …`. @see CommandCreateState.java:152-156 */
export function tagsClause(arg: RegexResult): string {
  const tags = arg.getLazzy('TAGS', 0);
  return tags === undefined || tags === '' ? '' : `, tagged ${tags}`;
}

/** ` displayed as "…"`. @see CommandCreateState.java:139-141 */
export function displayClause(display: string | undefined): string {
  return display === undefined ? '' : ` displayed as "${display}"`;
}

/** The `##[style]colour` text the two `LINECOLOR` groups came from. */
function lineColorText(arg: RegexResult): string | undefined {
  const style = arg.get('LINECOLOR', 0);
  const line = arg.get('LINECOLOR', 1);
  if (style === undefined && line === undefined) return undefined;
  return ['##', ...(style === undefined ? [] : ['[', style, ']']), line ?? ''].join('');
}

/** PORT-ONLY (D4): the colours `setColors` replaced, as written. */
export function recordAttributes(record: State, arg: RegexResult): void {
  setOrDelete(record, 'color', arg.get('COLOR', 0));
  setOrDelete(record, 'lineColor', lineColorText(arg));
}

/** PORT-ONLY (D4): the stereogroup `setStereotype` replaced, as written. */
export function recordStereogroup(record: State, arg: RegexResult): void {
  const group = arg.get(STEREOGROUP_KEY, 0);
  setOrDelete(record, 'stereogroup', group);
  setOrDelete(record, 'stereotype', group === undefined ? undefined : FIRST_LABEL.exec(group)?.[1]);
}

/** `code as "display"`, or `["display" as ]code`. @see CommandCreatePackageState.java:87-101, CommandCreatePackage2.java:86-100 */
export function codeAndDisplayOfGroup(): IRegex {
  return new RegexOr(
    new RegexConcat(
      new RegexLeaf(1, 'CODE1', '([%pLN_.]+)'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf('as'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf(1, 'DISPLAY1', '[%g]([^%g]+)[%g]'),
    ),
    new RegexConcat(
      new RegexOptional(
        new RegexConcat(
          new RegexLeaf(1, 'DISPLAY2', '[%g]([^%g]+)[%g]'),
          RegexLeaf.spaceOneOrMore(),
          new RegexLeaf('as'),
          RegexLeaf.spaceOneOrMore(),
        ),
      ),
      new RegexLeaf(1, 'CODE2', '([%pLN_.]+)'),
    ),
  );
}

/** ` {` or ` begin`. @see CommandCreatePackageState.java:112, CommandCreatePackage2.java:107 */
export function groupOpening(): IRegex {
  return new RegexLeaf('(?:[%s]*\\{|[%s]+begin)');
}

/** PORT-ONLY (D4): the record of a group a `{` line opened. `gotoGroup` mutes a leaf into a group, whatever its kind. */
export function recordGroup(records: StateRecords, group: Entity): State {
  const record = stateRecordOf(records, group);
  record.kind = 'normal';
  record.explicitComposite = true;
  return record;
}

/** PORT-ONLY (D4): the record of a leaf a core map or json command made, from its header's groups. */
export function recordLeaf(records: StateRecords, entity: Entity, arg: RegexResult): State {
  const record = stateRecordOf(records, entity);
  // The block form of json has `DISPLAY1`/`DISPLAY2`; map and the one-line json have the first group of `NAME`.
  const display = arg.getLazzy('DISPLAY', 0) ?? arg.get('NAME', 0);
  if (display !== undefined) record.display = eventuallyRemoveStartingAndEndingDoubleQuote(display);
  setOrDelete(record, 'color', arg.get('COLOR', 0));
  const stereotype = arg.get('STEREO', 0);
  setOrDelete(record, 'stereotype', stereotype === undefined ? undefined : FIRST_LABEL.exec(stereotype)?.[1]);
  return record;
}
