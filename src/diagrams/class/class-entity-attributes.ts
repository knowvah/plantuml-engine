/**
 * cmc T6: what the class commands set on the entity after creating or finding it, in the Java's order. The record
 * keeps the written text layout reads (D6, until the projection retires: #301/#303); the entity carries what core reads (`HideOrShow`'s stereotype
 * and tags, the bodier the portion fold reads, the colours, url, generic, visibility and static flag).
 *
 * - Class (`CommandCreateClass.java:212-250`, `CommandCreateClassMultilines.java:250-296`): visibility, stereotype
 *   and stereostyle when written, generic, url, colours (always, so an absent colour clears), static, tags.
 * - Element (`CommandCreateElementFull2.java:179-201`): display, stereotype when written, tags, url, the background.
 * - Body lines (`CommandCreateClassMultilines.java:306-313`, `CommandAddMethod.java:73-77`,
 *   `CommandAddData.java:73-77`): the visibility-present flag, then `getBodier().addFieldOrMethod`.
 *
 * The stereotype is built from the written `<<...>>` run, whose inner spacing decides `HideOrShow`'s label match
 * (cmde journal 27). A colour the colour set does not know refuses the command: `color().getColor(arg, …)` throws
 * `NoSuchColorException`, which `SingleLineCommand2.java:178-180` and `CommandMultilines2.java:119-122` turn into
 * `badColor()`.
 *
 * The parse-time skin param holds no skinparams (they reach the class engine through the theme at layout), so the
 * stereotype's circled radius is `SkinParam#getCircledCharacterRadius`'s default (`SkinParam.java:542-545`); nothing
 * reads it off the entity: layout reads the theme's radius (`class-member-rows.ts`).
 */
import { Colors } from '../../core/abel/Colors.js';
import { ColorType } from '../../core/abel/ColorType.js';
import type { Entity } from '../../core/abel/Entity.js';
import { Stereotag } from '../../core/abel/Stereotag.js';
import { CommandExecutionResult } from '../../core/command/CommandExecutionResult.js';
import { HColorSet, colorOrNeutral, parseColor } from '../../core/klimt/color/HColorSet.js';
import { NoSuchColorException } from '../../core/klimt/color/NoSuchColorException.js';
import { Display } from '../../core/klimt/creole/Display.js';
import { VisibilityModifier } from '../../core/skin/VisibilityModifier.js';
import { Stereotype } from '../../core/stereo/Stereotype.js';
import { resolveBadgeRadius } from '../../core/stereotype-decoration.js';
import { UrlBuilder } from '../../core/url/UrlBuilder.js';
import { UrlMode } from '../../core/url/UrlMode.js';
import type { AbstractClassOrObjectDiagram } from '../../core/objectdiagram/AbstractClassOrObjectDiagram.js';
import { dedentRawLines } from './class-body-enhanced.js';
import type { Classifier } from './class-classifier-ast.js';
import type { ClassifierDecl } from './class-declaration-parser.js';
import { refuseExecution, type ParseState } from './class-parse-state.js';

/**
 * The tail the class commands append to a lone visibility character, so `VisibilityModifier.getVisibilityModifier`
 * (more than two characters, the second unlike the first, `VisibilityModifier.java:254-260`) reads it.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandCreateClass.java:184
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandCreateClassMultilines.java:231,384
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandPackage.java:221
 */
export const VISIBILITY_PROBE_SUFFIX = 'FOO';

/** `CommandExecutionResult.badColor()`: "No such color", score 10. @see CommandExecutionResult.java:85-87 */
export const BAD_COLOR = CommandExecutionResult.badColor();

/** `LINECOLOR`: `##[dotted|dashed|bold]colour`, group 1 the style word, group 2 the colour. */
const LINE_COLOR_SPEC = /^##(?:\[(dotted|dashed|bold)\])?(\w*)$/;

/** What a class command parsed off its line, as written. */
export interface WrittenAttributes {
  /** The whole `<<...>>` run. */
  readonly stereotype?: string | undefined;
  /** `COLOR` and `LINECOLOR`, space-joined as the parser kept them. */
  readonly color?: string | undefined;
  /** The `[[...]]` text. */
  readonly url?: string | undefined;
  readonly tags?: readonly string[] | undefined;
}

/**
 * A spot's colour. The jar reads it with the throwing `getColor` (`StereotypeDecoration.java:163`, `:175`) and draws an
 * error page for a name it does not know; we draw, with the neutral (`colorOrNeutral`'s doc).
 */
const spotColorOf = (name: string): ReturnType<typeof parseColor> => parseColor(colorOrNeutral(name));

/** `Stereotype.build(stereo, getCircledCharacterRadius(), getFont(CIRCLED_CHARACTER), getIHtmlColorSet())`. */
export function classStereotypeOf(written: string): Stereotype {
  return Stereotype.build(written, resolveBadgeRadius(), undefined, spotColorOf);
}

/** The `COLOR` and `LINECOLOR` halves of the parser's space-joined colour token. */
function splitColorSpec(spec: string): { color: string | undefined; lineColor: string | undefined } {
  const at = spec.lastIndexOf('##');
  if (at === -1 || (at > 0 && spec.charAt(at - 1) !== ' ')) return { color: spec, lineColor: undefined };
  const color = spec.slice(0, at).trim();
  return { color: color === '' ? undefined : color, lineColor: spec.slice(at) };
}

/**
 * `color().getColor(arg, set)`, then the `LINECOLOR` colour and legacy stroke. Throws `NoSuchColorException`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandCreateClass.java:237-246
 */
export function classColorsOf(spec: string | undefined): Colors {
  if (spec === undefined) return Colors.empty();
  const set = HColorSet.instance();
  const { color, lineColor } = splitColorSpec(spec);
  let colors = color === undefined ? Colors.empty() : Colors.parse(color, set, ColorType.BACK);
  const line = lineColor === undefined ? null : LINE_COLOR_SPEC.exec(lineColor);
  if (line !== null) {
    if (line[2] !== undefined && line[2] !== '') colors = colors.add(ColorType.LINE, set.getColor(line[2]));
    if (line[1] !== undefined) colors = colors.addLegacyStroke(line[1]);
  }
  return colors;
}

/** `new UrlBuilder(getValue("topurl"), STRICT).getUrl(urlString)`, then `addUrl`. @see CommandCreateClass.java:228-233 */
export function addUrl(diagram: AbstractClassOrObjectDiagram, entity: Entity, url: string | undefined): void {
  if (url === undefined) return;
  const built = new UrlBuilder(diagram.getSkinParam().getValue('topurl') ?? null, UrlMode.STRICT).getUrl(url);
  if (built !== null) entity.addUrl(built);
}

/** `CommandCreateClassMultilines.addTags`: one `Stereotag` per `$tag`. @see CommandCreateClassMultilines.java:329-339 */
function addTags(entity: Entity, tags: readonly string[] | undefined): void {
  for (const tag of tags ?? []) entity.addStereotag(new Stereotag(tag));
}

/** What `build` answers, or undefined when it throws `NoSuchColorException`. */
export function withAcceptedColor<T>(build: () => T): T | undefined {
  try {
    return build();
  } catch (error) {
    if (!(error instanceof NoSuchColorException)) throw error;
    return undefined;
  }
}

/** Runs `set`, or answers false when it throws `NoSuchColorException`. */
export function colorAccepted(set: () => void): boolean {
  return (
    withAcceptedColor(() => {
      set();
      return true;
    }) ?? false
  );
}

/** A class command's own fields. */
export interface ClassAttributes extends WrittenAttributes {
  /** The leading `VISIBILITY` character. */
  readonly visibility?: string | undefined;
  /** The generic, verbatim. */
  readonly generic?: string | undefined;
  /** `TYPE` holds `STATIC`. */
  readonly isStatic: boolean;
}

/**
 * The class commands' attributes, after `setLastEntity`. False when a colour refuses.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandCreateClass.java:212-250
 */
export function applyClassAttributes(
  diagram: AbstractClassOrObjectDiagram,
  entity: Entity,
  written: ClassAttributes,
): boolean {
  const visibility =
    written.visibility === undefined
      ? undefined
      : (VisibilityModifier.getVisibilityModifier(`${written.visibility}${VISIBILITY_PROBE_SUFFIX}`, false) ??
        undefined);
  entity.setVisibilityModifier(visibility);
  if (written.stereotype !== undefined) {
    entity.setStereotype(classStereotypeOf(written.stereotype));
    entity.setStereostyle(written.stereotype);
  }
  if (written.generic !== undefined) entity.setGeneric(written.generic);
  addUrl(diagram, entity, written.url);
  if (!colorAccepted(() => entity.setColors(classColorsOf(written.color)))) return false;
  if (written.isStatic) entity.setStatic(true);
  addTags(entity, written.tags);
  return true;
}

/**
 * `CommandCreateElementFull2`'s attributes. False when the background refuses.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandCreateElementFull2.java:179-201
 */
export function applyElementAttributes(
  diagram: AbstractClassOrObjectDiagram,
  entity: Entity,
  display: string,
  written: WrittenAttributes,
): boolean {
  entity.setDisplay(Display.getWithNewlines(diagram.getPragma(), display));
  if (written.stereotype !== undefined) entity.setStereotype(classStereotypeOf(written.stereotype));
  addTags(entity, written.tags);
  addUrl(diagram, entity, written.url);
  const back = written.color;
  return colorAccepted(() =>
    entity.setSpecificColorTOBEREMOVED(
      ColorType.BACK,
      back === undefined ? undefined : HColorSet.instance().getColor(back),
    ),
  );
}

/**
 * One body line: the visibility-present flag, then the bodier.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandCreateClassMultilines.java:306-313
 */
export function addBodyLine(diagram: AbstractClassOrObjectDiagram, entity: Entity, s: string): boolean {
  if (s.length > 0 && VisibilityModifier.isVisibilityCharacter(s)) diagram.setVisibilityModifierPresent(true);
  return entity.getBodier().addFieldOrMethod(s);
}

/** `badColor()`: a single line refuses at once; a block's refusal lands on its closing line (`PSystemError.java:102-104`). */
export function refuseBadColor(state: ParseState, block: boolean): void {
  if (block) {
    state.pendingBodyRefusal = { message: BAD_COLOR.getError(), score: BAD_COLOR.getScore() };
    return;
  }
  refuseExecution(state, BAD_COLOR.getError(), BAD_COLOR.getScore());
}

/** How a declaration reached its entity. */
export interface DeclMode {
  /** `CommandCreateClass`/`CommandCreateClassMultilines`, else `CommandCreateElementFull2`. */
  readonly classCommand: boolean;
  /** The entity existed before the line. */
  readonly redeclared: boolean;
}

/**
 * A declaration's attributes on its entity, after `setLastEntity`. False, with the refusal set, when a colour is
 * unknown. The multi-line command also gives an existing entity a written display (`CommandCreateClassMultilines.java
 * :243-247`).
 */
export function applyDeclAttributes(state: ParseState, entity: Entity, decl: ClassifierDecl, mode: DeclMode): boolean {
  const d = state.diagram;
  const written = {
    stereotype: decl.stereotype === undefined ? undefined : `<<${decl.stereotype}>>`,
    color: decl.color,
    url: decl.urlText,
    tags: decl.tags,
  };
  let ok: boolean;
  if (mode.classCommand) {
    if (decl.opensBody && mode.redeclared && decl.display !== decl.id)
      entity.setDisplay(Display.getWithNewlines(d.getPragma(), decl.display));
    ok = applyClassAttributes(d, entity, {
      ...written,
      visibility: decl.visibilityModifier,
      generic: decl.typeParamsRawText,
      isStatic: decl.isStatic === true,
    });
  } else ok = applyElementAttributes(d, entity, decl.display, written);
  if (!ok) refuseBadColor(state, decl.opensBody);
  return ok;
}

/**
 * How many of a record's `rawBodyLines` a closed body already fed. The record accumulates every block of a reopened
 * classifier (`class A {` twice), while each block feeds only its own lines. Keyed by record, so a parse never sees
 * another parse's entries; parsing is synchronous, so there is no concurrent access.
 */
const fedRawLines = new WeakMap<Classifier, number>();

/**
 * A closed brace body into its entity's bodier, as the block's `executeNow` does after the header: a class takes this
 * block's lines after `trimSmart(1)` (`CommandCreateClassMultilines.java:300-313`), an object its trimmed non-empty
 * lines (`CommandCreateEntityObjectMultilines.java:117-127`). A map feeds its rows as they are read and a json block
 * sets its value; neither comes here. Runs before the record's own dedent of the accumulated lines.
 */
export function feedClosedBody(diagram: AbstractClassOrObjectDiagram, classifier: Classifier): void {
  const entity = classifier.entity;
  if (entity === undefined || classifier.kind === 'map' || classifier.kind === 'json') return;
  const all = classifier.rawBodyLines ?? [];
  const block = all.slice(fedRawLines.get(classifier) ?? 0);
  fedRawLines.set(classifier, all.length);
  const body =
    classifier.kind === 'object' ? block.map((l) => l.trim()).filter((l) => l.length > 0) : dedentRawLines(block);
  for (const s of body) addBodyLine(diagram, entity, s);
}

/** What a group opener sets on its group; the commands differ in the stereotype's build and the colour setter. */
export interface GroupAttributes extends WrittenAttributes {
  readonly visibility?: string | undefined;
  /** `Stereotype.build(s)` (true), or `Stereotype.build(s, false)` (`CommandPackageWithUSymbol.java:204-206`). */
  readonly automaticPackageStyle: boolean;
  /** `setColors(color().getColor(...))` (true), or `setSpecificColorTOBEREMOVED(BACK, getColor(color))` (false). */
  readonly colors: boolean;
}

/**
 * A group opener's attributes on the current group. False, with the refusal set, when a colour is unknown.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandPackage.java:186-210
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandNamespace.java:113-128
 */
export function applyGroupAttributes(state: ParseState, group: Entity, written: GroupAttributes): boolean {
  const modifier =
    written.visibility === undefined
      ? null
      : VisibilityModifier.getVisibilityModifier(`${written.visibility}${VISIBILITY_PROBE_SUFFIX}`, false);
  if (modifier !== null) group.setVisibilityModifier(modifier);
  if (written.stereotype !== undefined)
    group.setStereotype(Stereotype.build(written.stereotype, written.automaticPackageStyle));
  addTags(group, written.tags);
  addUrl(state.diagram, group, written.url);
  const color = written.color;
  const ok = colorAccepted(() => {
    if (written.colors)
      group.setColors(color === undefined ? Colors.empty() : Colors.parse(color, HColorSet.instance(), ColorType.BACK));
    else if (color !== undefined)
      group.setSpecificColorTOBEREMOVED(ColorType.BACK, HColorSet.instance().getColor(color));
  });
  if (!ok) refuseBadColor(state, false);
  return ok;
}
