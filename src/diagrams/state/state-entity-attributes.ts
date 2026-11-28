/**
 * cms T7a: what a state declaration sets on its entity, as the three commands set it.
 *
 * - `CommandCreateState` (a leaf), pass ONE only: `setDisplay`, `setStereotype(stereogroup.buildStereotype())`,
 *   `addUrl`, `setColors` (the `#...` spec, the `##[style]colour` line colour, the stereogroup's inner colours) and
 *   `addTags`.
 * - `CommandCreatePackageState` (a `state X {` composite), every pass: `setDisplay` only for an explicit display (the
 *   group was created with the name), then the same stereotype, url, colours and tags.
 * - `CommandCreatePackage2` (a `frame X {`), every pass: the stereotype only when written, url, colours without the
 *   stereogroup.
 *
 * The AST projection reads the stereotags back (`State.tags`). Display, stereotype, colours and url stay raw on the
 * `State` record too, because no entity getter gives the written token back (a `Display`, `Stereotype`, `Colors` or
 * `Url` is the parsed form; journal T7a).
 */
import type { Entity } from '../../core/abel/Entity.js';
import { Colors } from '../../core/abel/Colors.js';
import { ColorType } from '../../core/abel/ColorType.js';
import { Stereotag } from '../../core/abel/Stereotag.js';
import { HColorSet } from '../../core/klimt/color/HColorSet.js';
import { NoSuchColorException } from '../../core/klimt/color/NoSuchColorException.js';
import { Display } from '../../core/klimt/creole/Display.js';
import { Stereogroup } from '../../core/stereo/Stereogroup.js';
import { Stereotype } from '../../core/stereo/Stereotype.js';
import { UrlBuilder } from '../../core/url/UrlBuilder.js';
import { UrlMode } from '../../core/url/UrlMode.js';
import type { State } from './ast.js';
import type { ParseState } from './state-parse-state.js';

/** `CommandExecutionResult.badColor()`: "No such color", score 10 (`CommandExecutionResult.java:85-87`), what
 *  `SingleLineCommand2#execute` returns for a `NoSuchColorException` (`SingleLineCommand2.java:178-180`). */
const BAD_COLOR = 'No such color';
const BAD_COLOR_SCORE = 10;

/** `##[dotted|dashed|bold]colour`: `LINECOLOR` group 0 is the style word, group 1 the colour. */
const LINE_COLOR_SPEC = /^##(?:\[(dotted|dashed|bold)\])?(\w*)$/;

/** The written stereogroup (`<<a>><<b>>` inner text as the declaration regex captured it). */
function stereogroupOf(source: State): Stereogroup {
  return Stereogroup.build(source.stereotype === undefined ? undefined : `<<${source.stereotype}>>`);
}

/**
 * `color().getColor(arg, colorSet)`, the `LINECOLOR` colour and legacy stroke, and (leaf and composite) the
 * stereogroup's inner colours. @see CommandCreateState.java:216-228
 */
function colorsOf(source: State, withStereogroup: boolean): Colors {
  const set = HColorSet.instance();
  let colors = source.color === undefined ? Colors.empty() : Colors.parse(source.color, set, ColorType.BACK);
  const spec = source.lineColor === undefined ? null : LINE_COLOR_SPEC.exec(source.lineColor);
  if (spec !== null) {
    if (spec[2] !== undefined && spec[2] !== '') colors = colors.add(ColorType.LINE, set.getColor(spec[2]));
    if (spec[1] !== undefined) colors = colors.addLegacyStroke(spec[1]);
  }
  if (withStereogroup) colors = colors.mergeWith(stereogroupOf(source).getInnerColors(set));
  return colors;
}

/** `addUrl(new UrlBuilder(topurl, STRICT).getUrl(urlString))`. @see CommandCreateState.java:207-212 */
function addUrl(ps: ParseState, entity: Entity, source: State): void {
  if (source.url === undefined) return;
  const url = new UrlBuilder(ps.diagram.getSkinParam().getValue('topurl') ?? null, UrlMode.STRICT).getUrl(source.url);
  if (url !== null) entity.addUrl(url);
}

/** `CommandCreateClassMultilines.addTags`: one `Stereotag` per `$tag`. @see CommandCreateClassMultilines.java:329-339 */
function addTags(entity: Entity, source: State): void {
  for (const tag of source.tags ?? []) entity.addStereotag(new Stereotag(tag));
}

/** `setColors`, or the command's "No such color" execution error. */
function setColors(ps: ParseState, entity: Entity, source: State, withStereogroup: boolean): void {
  try {
    entity.setColors(colorsOf(source, withStereogroup));
  } catch (error) {
    if (!(error instanceof NoSuchColorException)) throw error;
    ps.executionError = BAD_COLOR;
    ps.executionErrorScore = BAD_COLOR_SCORE;
  }
}

/** `CommandCreateState`'s pass-ONE block. @see CommandCreateState.java:202-236 */
export function applyLeafAttributes(ps: ParseState, entity: Entity, source: State, display: string): void {
  entity.setDisplay(Display.getWithNewlines(ps.diagram.getPragma(), display));
  entity.setStereotype(stereogroupOf(source).buildStereotype());
  addUrl(ps, entity, source);
  setColors(ps, entity, source, true);
  addTags(entity, source);
}

/** `CommandCreatePackageState`, after `gotoGroup`. @see CommandCreatePackageState.java:170-210 */
export function applyGroupAttributes(ps: ParseState, entity: Entity, source: State, explicitDisplay: boolean): void {
  if (explicitDisplay) entity.setDisplay(Display.getWithNewlines(ps.diagram.getPragma(), source.display));
  entity.setStereotype(stereogroupOf(source).buildStereotype());
  addUrl(ps, entity, source);
  setColors(ps, entity, source, true);
  addTags(entity, source);
}

/** `CommandCreatePackage2`, after `gotoGroup(…, PACKAGE, USymbols.FRAME)`. @see CommandCreatePackage2.java:150-180 */
export function applyFrameAttributes(
  ps: ParseState,
  entity: Entity,
  source: State,
  stereotype: string | undefined,
): void {
  if (stereotype !== undefined) entity.setStereotype(Stereotype.build(`<<${stereotype}>>`));
  addUrl(ps, entity, source);
  setColors(ps, entity, source, false);
}
