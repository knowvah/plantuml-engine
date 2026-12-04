/**
 * cmc T8: the class diagram's hide/show and remove/restore commands, calling the core method the Java command calls
 * with the arguments it builds. `ClassDiagramFactory` registers them in this order (`CommonCommands.addCommonHides`,
 * then `CommandHideShow2`, then `CommandRemoveRestore`, `ClassDiagramFactory.java:110-114`), and the first whose grammar
 * matches the line runs, so a line two grammars accept goes to the earlier one (`hide  members`, two spaces, is
 * `CommandHideShowByVisibility` with no visibility, a no-op).
 *
 * `CommandHideEmptyDescription` (`hide empty description`, first in `addCommonHides`) sets a flag only the description
 * and state images read; the class engine keeps consuming the line, unchanged.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandHideShowByVisibility.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandHideShowByGender.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandHideShow2.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandRemoveRestore.java
 */
import type { EntityGender } from '../../core/abel/EntityGender.js';
import {
  all,
  and,
  byClassName,
  byEntityAlone,
  byEntityType,
  byPackage,
  byStereotype,
  emptyFields,
  emptyMethods,
} from '../../core/abel/EntityGenderUtils.js';
import { EntityPortion } from '../../core/abel/EntityPortion.js';
import { LeafType } from '../../core/abel/LeafType.js';
import { RegexConcat } from '../../core/regex/RegexConcat.js';
import { RegexLeaf } from '../../core/regex/RegexLeaf.js';
import { RegexOptional } from '../../core/regex/RegexOptional.js';
import type { RegexResult } from '../../core/regex/RegexResult.js';
import { VisibilityModifier } from '../../core/skin/VisibilityModifier.js';
import { eventuallyRemoveStartingAndEndingDoubleQuote } from '../../core/url/Url.js';
import type { ClassDiagram } from './ClassDiagram.js';
import { refuseExecution, type ParseState } from './class-parse-state.js';

/** @see CommandHideShowByVisibility.java:69-79 */
const BY_VISIBILITY = RegexConcat.build(
  'CommandHideShowByVisibility',
  RegexLeaf.start(),
  new RegexLeaf(1, 'COMMAND', '(hide|show)'),
  RegexLeaf.spaceOneOrMore(),
  new RegexLeaf(
    1,
    'VISIBILITY',
    '((?:public|private|protected|package)?(?:[,%s]+(?:public|private|protected|package))*)',
  ),
  RegexLeaf.spaceOneOrMore(),
  new RegexLeaf(1, 'PORTION', '(members?|attributes?|fields?|methods?)'),
  RegexLeaf.end(),
);

/** @see CommandHideShowByGender.java:72-86 */
const BY_GENDER = RegexConcat.build(
  'CommandHideShowByGender',
  RegexLeaf.start(),
  new RegexLeaf(1, 'COMMAND', '(hide|show)'),
  RegexLeaf.spaceOneOrMore(),
  new RegexLeaf(
    1,
    'GENDER',
    '(?:(class|object|interface|enum|annotation|dataclass|record|abstract|[%pLN_.]+|[%g][^%g]+[%g]|\\<\\<.*\\>\\>)[%s]+)*?',
  ),
  new RegexOptional(RegexConcat.build('EMPTY', new RegexLeaf(1, 'EMPTY', '(empty)'), RegexLeaf.spaceOneOrMore())),
  new RegexLeaf(1, 'PORTION', '(members?|attributes?|fields?|methods?|circles?|circled?|stereotypes?)'),
  RegexLeaf.end(),
);

/** @see CommandHideShow2.java:60-66 */
const HIDE_SHOW_2 = RegexConcat.build(
  'CommandHideShow2',
  RegexLeaf.start(),
  new RegexLeaf(1, 'COMMAND', '(hide|hide-class|show|show-class)'),
  RegexLeaf.spaceOneOrMore(),
  new RegexLeaf(1, 'WHAT', '([^%s]+|\\<\\<.*\\>\\>)'),
  RegexLeaf.end(),
);

/** @see CommandRemoveRestore.java:58-64 */
const REMOVE_RESTORE = RegexConcat.build(
  'CommandRemoveRestore',
  RegexLeaf.start(),
  new RegexLeaf(1, 'COMMAND', '(remove|restore)'),
  RegexLeaf.spaceOneOrMore(),
  new RegexLeaf(1, 'WHAT', '(.+)'),
  RegexLeaf.end(),
);

/**
 * `CommandHideShowByGender`'s type keywords and their leaf types. Each table here is a `Map`, so user text such as
 * `constructor` never reads an `Object.prototype` member. @see CommandHideShowByGender.java:233-260
 */
const GENDER_TYPES: ReadonlyMap<string, LeafType> = new Map([
  ['class', LeafType.CLASS],
  ['object', LeafType.OBJECT],
  ['interface', LeafType.INTERFACE],
  ['enum', LeafType.ENUM],
  ['abstract', LeafType.ABSTRACT_CLASS],
  ['annotation', LeafType.ANNOTATION],
  ['protocol', LeafType.PROTOCOL],
  ['struct', LeafType.STRUCT],
  ['exception', LeafType.EXCEPTION],
  ['metaclass', LeafType.METACLASS],
  ['stereotype', LeafType.STEREOTYPE],
  ['dataclass', LeafType.DATACLASS],
  ['record', LeafType.RECORD],
]);

/** `getEntityPortion`: the first three letters, lower-cased. @see CommandHideShowByGender.java:296-313 */
const PORTION_BY_PREFIX: ReadonlyMap<string, EntityPortion> = new Map([
  ['met', EntityPortion.METHOD],
  ['mem', EntityPortion.MEMBER],
  ['att', EntityPortion.FIELD],
  ['fie', EntityPortion.FIELD],
  ['cir', EntityPortion.CIRCLED_CHARACTER],
  ['ste', EntityPortion.STEREOTYPE],
]);

function portionOf(s: string): EntityPortion {
  const portion = PORTION_BY_PREFIX.get(s.slice(0, 3).toLowerCase());
  if (portion === undefined) throw new Error('IllegalArgumentException');
  return portion;
}

/** Each visibility word's field and method modifiers. @see CommandHideShowByVisibility.java:143-167 */
const VISIBILITIES: ReadonlyMap<string, readonly [VisibilityModifier, VisibilityModifier]> = new Map([
  ['public', [VisibilityModifier.PUBLIC_FIELD, VisibilityModifier.PUBLIC_METHOD]],
  ['private', [VisibilityModifier.PRIVATE_FIELD, VisibilityModifier.PRIVATE_METHOD]],
  ['protected', [VisibilityModifier.PROTECTED_FIELD, VisibilityModifier.PROTECTED_METHOD]],
  ['package', [VisibilityModifier.PACKAGE_PRIVATE_FIELD, VisibilityModifier.PACKAGE_PRIVATE_METHOD]],
] as const);

/** `executeArgClass`. @see CommandHideShowByVisibility.java:120-141 */
function executeByVisibility(diagram: ClassDiagram, arg: RegexResult): void {
  const portion = portionOf(arg.get('PORTION', 0)!);
  const visibilities = new Set<VisibilityModifier>();
  for (const token of (arg.get('VISIBILITY', 0) ?? '').toLowerCase().split(/[ ,]+/)) {
    const pair = VISIBILITIES.get(token);
    if (pair === undefined) continue;
    if (portion === EntityPortion.MEMBER || portion === EntityPortion.FIELD) visibilities.add(pair[0]);
    if (portion === EntityPortion.MEMBER || portion === EntityPortion.METHOD) visibilities.add(pair[1]);
  }
  diagram.hideOrShowVisibilityModifier(visibilities, arg.get('COMMAND', 0)!.toLowerCase() === 'show');
}

/** The written gender: all, a type, a stereotype, a class name (methods) or one entity; a string is the error. */
function genderOf(diagram: ClassDiagram, written: string | undefined, portion: EntityPortion): EntityGender | string {
  if (written === undefined) return all();
  const type = GENDER_TYPES.get(written.toLowerCase());
  if (type !== undefined) return byEntityType(type);
  if (written.startsWith('<<')) return byStereotype(written);
  const arg1 = eventuallyRemoveStartingAndEndingDoubleQuote(written);
  const quark = diagram.quarkInContext(true, diagram.cleanId(arg1) ?? arg1);
  if (portion === EntityPortion.METHOD) return byClassName(arg1);
  const entity = quark.getData();
  return entity === undefined ? `No such element ${quark.getName()}` : byEntityAlone(entity);
}

/** `emptyByGender`. @see CommandHideShowByGender.java:88-99 */
function emptyByGender(portion: EntityPortion): EntityGender {
  if (portion === EntityPortion.METHOD) return emptyMethods();
  if (portion === EntityPortion.FIELD) return emptyFields();
  if (portion === EntityPortion.MEMBER) throw new Error('IllegalArgumentException');
  return all();
}

/** `executeClassDiagram`; the error message when it refuses. @see CommandHideShowByGender.java:226-293 */
function executeByGender(diagram: ClassDiagram, arg: RegexResult): string | undefined {
  const portion = portionOf(arg.get('PORTION', 0)!);
  let gender = genderOf(diagram, arg.get('GENDER', 0), portion);
  if (typeof gender === 'string') return gender;
  const empty = arg.get('EMPTY', 0) !== undefined;
  const emptyMembers = empty && portion === EntityPortion.MEMBER;
  if (empty && !emptyMembers) gender = and(gender, emptyByGender(portion));
  if (!diagram.getCurrentGroup().isRoot()) gender = and(gender, byPackage(diagram.getCurrentGroup()));
  const show = arg.get('COMMAND', 0)!.toLowerCase() === 'show';
  if (emptyMembers) {
    diagram.hideOrShow(and(gender, emptyByGender(EntityPortion.FIELD)), EntityPortion.FIELD, show);
    diagram.hideOrShow(and(gender, emptyByGender(EntityPortion.METHOD)), EntityPortion.METHOD, show);
  } else diagram.hideOrShow(gender, portion, show);
  return undefined;
}

/**
 * Runs the first of the class hide/show commands whose grammar matches `line` on `state.diagram`. False when none
 * matches; a command that errors sets the refusal (`CommandExecutionResult.error`, score 0) at the current line.
 */
export function runHideShowCommand(state: ParseState, line: string): boolean {
  const diagram = state.diagram;
  const byVisibility = BY_VISIBILITY.matcher(line);
  if (byVisibility !== undefined) {
    executeByVisibility(diagram, byVisibility);
    return true;
  }
  const byGender = BY_GENDER.matcher(line);
  if (byGender !== undefined) {
    const error = executeByGender(diagram, byGender);
    if (error !== undefined) {
      refuseExecution(state, error);
    }
    return true;
  }
  const hideShow2 = HIDE_SHOW_2.matcher(line);
  if (hideShow2 === undefined) return false;
  const command = hideShow2.get('COMMAND', 0)!.charAt(0);
  diagram.hideOrShow2(hideShow2.get('WHAT', 0)!.trim(), command === 's' || command === 'S');
  return true;
}

/** `CommandRemoveRestore#executeArg`. False when the grammar does not match. @see CommandRemoveRestore.java:79-85 */
export function runRemoveRestoreCommand(state: ParseState, line: string): boolean {
  const arg = REMOVE_RESTORE.matcher(line);
  if (arg === undefined) return false;
  state.diagram.removeOrRestore(arg.get('WHAT', 0)!.trim(), arg.get('COMMAND', 0)!.toLowerCase() === 'restore');
  return true;
}
