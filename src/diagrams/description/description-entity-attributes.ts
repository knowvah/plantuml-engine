/**
 * cmde T6: the attributes a description command sets on the entity after creating or finding it, in the Java's
 * order, from the record the command parsed (D6: the record keeps the written text layout reads).
 *
 * - Leaf (`CommandCreateElementFull.java:330-356`): stereotype when written, tags, url, colours (always, so an absent
 *   colour clears).
 * - Group (`CommandPackageWithUSymbol.java:213-224`): stereotype when written, url, tags, colours.
 *
 * The stereotype is built from the written `<<...>>` runs the parser kept (else from the parsed labels); `HideOrShow`
 * and the skin's stereotype styles read its labels. A colour the colour set does not know refuses the command, as `color().getColor(arg, …)`
 * throws `NoSuchColorException` (`SingleLineCommand2.java:178-180`, score 10; jar: `component B #notacolour` is
 * "No such color").
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandCreateElementFull.java:330-356
 */
import { Colors } from '../../core/abel/Colors.js';
import { ColorType } from '../../core/abel/ColorType.js';
import type { Entity } from '../../core/abel/Entity.js';
import { Stereotag } from '../../core/abel/Stereotag.js';
import { HColorSet, parseSimpleColor } from '../../core/klimt/color/HColorSet.js';
import { NoSuchColorException } from '../../core/klimt/color/NoSuchColorException.js';
import { Stereotype } from '../../core/stereo/Stereotype.js';
import { UrlBuilder } from '../../core/url/UrlBuilder.js';
import { UrlMode } from '../../core/url/UrlMode.js';
import type { DescriptiveNode } from './ast.js';
import { writtenStereotypeRun } from './parse-helpers-stereotype.js';
import type { ParseState } from './parse-state.js';

/** `CommandExecutionResult.badColor()`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandExecutionResult.java:85-87 */
const BAD_COLOR = 'No such color';
const BAD_COLOR_SCORE = 10;

/**
 * The entity's `Stereotype`, from the written `<<...>>` runs when the parser kept them: their inner spacing decides
 * `HideOrShow`'s label match (jar: `hide << q >>` leaves `<<  q  >>` drawn, isw-T2c description-hide-entity), and
 * `<<$sprite>>` gives no label at all. A group takes `Stereotype.build(stereotype, false)`, a leaf the complex build.
 * @see CommandPackageWithUSymbol.java:212-214, CommandCreateElementFull.java:333-336
 */
function setStereotype(entity: Entity, node: DescriptiveNode): void {
  const labels = node.stereotype;
  if (labels === undefined) return;
  const run = writtenStereotypeRun(labels) ?? (labels.length === 0 ? undefined : `<<${labels.join('>><<')}>>`);
  if (run === undefined) return;
  entity.setStereotype(
    entity.isGroup() ? Stereotype.build(run, false) : Stereotype.build(run, 0, undefined, parseSimpleColor),
  );
}

function addTags(entity: Entity, node: DescriptiveNode): void {
  for (const tag of node.tags ?? []) entity.addStereotag(new Stereotag(tag));
}

/** `entity.addUrl(new UrlBuilder(topurl, STRICT).getUrl(...))` for the node's raw `[[…]]` token: a declaration's, or the
 *  one a `url of X is` line gives (`command-table-directives.ts`). */
export function addUrl(state: ParseState, entity: Entity, node: DescriptiveNode): void {
  if (node.url === undefined) return;
  const url = new UrlBuilder(state.diagram.getSkinParam().getValue('topurl') ?? null, UrlMode.STRICT).getUrl(node.url);
  if (url !== null) entity.addUrl(url);
}

/** `make`'s colours; undefined, with the refusal set, when a colour is unknown (`NoSuchColorException`). */
export function colorsOrRefusal(state: ParseState, make: () => Colors): Colors | undefined {
  try {
    return make();
  } catch (error) {
    if (!(error instanceof NoSuchColorException)) throw error;
    state.executionError = BAD_COLOR;
    state.executionErrorScore = BAD_COLOR_SCORE;
    return undefined;
  }
}

/** `color().getColor(arg, colorSet)` over a command's `#...` token. */
export function writtenColors(raw: string | undefined, mainType: ColorType): Colors {
  return raw === undefined ? Colors.empty() : Colors.parse(raw, HColorSet.instance(), mainType);
}

/** {@link writtenColors}; undefined, with the refusal set, when a colour is unknown. */
export function commandColors(state: ParseState, raw: string | undefined, mainType: ColorType): Colors | undefined {
  return colorsOrRefusal(state, () => writtenColors(raw, mainType));
}

/** False, with the refusal set, when a colour is unknown. */
function setColors(state: ParseState, entity: Entity, node: DescriptiveNode): boolean {
  const colors = commandColors(state, node.color, ColorType.BACK);
  if (colors !== undefined) entity.setColors(colors);
  return colors !== undefined;
}

/** A leaf's attributes. False when the command refuses. @see CommandCreateElementFull.java:330-356 */
export function applyLeafAttributes(state: ParseState, entity: Entity, node: DescriptiveNode): boolean {
  setStereotype(entity, node);
  addTags(entity, node);
  addUrl(state, entity, node);
  return setColors(state, entity, node);
}

/** A group's attributes, on every opener of it. False when the command refuses. @see CommandPackageWithUSymbol.java:213-224 */
export function applyGroupAttributes(state: ParseState, entity: Entity, node: DescriptiveNode): boolean {
  setStereotype(entity, node);
  addUrl(state, entity, node);
  addTags(entity, node);
  return setColors(state, entity, node);
}
