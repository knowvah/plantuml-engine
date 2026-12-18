import { CommandExecutionResult } from '../../command/CommandExecutionResult.js';
import type { ParserPass } from '../../command/ParserPass.js';
import { SingleLineCommand2 } from '../../command/SingleLineCommand2.js';
import type { IRegex } from '../../regex/IRegex.js';
import { RegexConcat } from '../../regex/RegexConcat.js';
import { RegexLeaf } from '../../regex/RegexLeaf.js';
import { RegexOptional } from '../../regex/RegexOptional.js';
import type { RegexResult } from '../../regex/RegexResult.js';
import type { LineLocation } from '../../tim/LineLocation.js';
import { eventuallyRemoveStartingAndEndingDoubleQuote } from '../../url/Url.js';
import type { DiagramTypeOwner } from './CommandHideShowByVisibility.js';

/** @see CommandHideShowByGender.java:103-104 */
const TYPE_KEYWORDS: readonly string[] = [
  'class',
  'object',
  'interface',
  'enum',
  'abstract',
  'annotation',
  'protocol',
  'struct',
  'exception',
  'metaclass',
  'stereotype',
  'dataclass',
  'record',
];

/** What each portion's first three letters name. @see CommandHideShowByGender.java:124-135 */
const PORTION_NAMES: ReadonlyMap<string, string> = new Map([
  ['met', 'methods'],
  ['mem', 'members (fields and methods)'],
  ['cir', 'circled character icon'],
  ['ste', 'stereotype'],
]);

/**
 * One word or quoted name of `GENDER`. Upstream lists the keywords (`class|object|…`) before `[%pLN_.]+`, which takes
 * each of them too.
 */
const GENDER_NAME = '([%pLN_.]+|[%g][^%g]+[%g])[%s]+';

/**
 * Upstream's `(?:(class|…|[%pLN_.]+|[%g][^%g]+[%g]|\<\<.*\>\>)[%s]+)*?` with one way to read each piece. There a word
 * that is also a keyword is read in two ways, and a `<<…>>` ends at any `>>` with another one after it, so a line that
 * does not match is read in 2^N ways. Here a keyword is a name, and there is one `<<…>>`: it starts at the first `<<`,
 * and whatever a second one could end on, the first one's `.*` ends on before it. The same lines match, and the piece
 * upstream's group holds (the last one) is {@link genderOf}.
 * @see CommandHideShowByGender.java:78-79
 */
const GENDER = `(?:${GENDER_NAME})*?(?:(\\<\\<.*\\>\\>)[%s]+(?:${GENDER_NAME})*?)?`;
/** The groups of {@link GENDER}: a name, the `<<…>>`, a name after it. */
const GENDER_GROUPS = 3;

/** `arg.get("GENDER", 0)`: the last piece written. @see CommandHideShowByGender.java:139, 174, 184, 232 */
export function genderOf(arg: RegexResult): string | undefined {
  return arg.get('GENDER', 2) ?? arg.get('GENDER', 1) ?? arg.get('GENDER', 0);
}

/** The clause naming the elements. @see CommandHideShowByGender.java:137-147 */
function genderClause(gender: string | undefined): string {
  if (gender === undefined) return ' of all elements';
  if (gender.startsWith('<<')) return ` of the elements stereotyped ${gender}`;
  if (TYPE_KEYWORDS.includes(gender.toLowerCase())) return ` of every ${gender.toLowerCase()}`;
  return ` of '${eventuallyRemoveStartingAndEndingDoubleQuote(gender)}'`;
}

/** The branches `executeArg` takes on the other diagram types, and where each is. @see CommandHideShowByGender.java:155-162 */
const UNPORTED: Readonly<Record<string, string>> = {
  CLASS: '227-296 (the class step of #300)',
  OBJECT: '227-296 (the class step of #300)',
  DESCRIPTION: '181-225 (the description step of #300)',
  SEQUENCE: '168-179',
};

/**
 * `hide empty members`, `hide <<foo>> stereotype`, …: hides a portion of the elements a filter selects. A class,
 * object, description or sequence diagram acts on it; those engines do not run this command yet, so their branches
 * (`:168-316`) are ported with their moves (issue #300). Every other diagram ignores it.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandHideShowByGender.java:64-323
 */
export class CommandHideShowByGender<S extends DiagramTypeOwner = DiagramTypeOwner> extends SingleLineCommand2<S> {
  /** @see CommandHideShowByGender.java:70-72 */
  public constructor() {
    super(CommandHideShowByGender.getRegexConcat());
  }

  /** @see CommandHideShowByGender.java:74-87 */
  static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandHideShowByGender',
      RegexLeaf.start(),
      new RegexLeaf(1, 'COMMAND', '(hide|show)'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf(GENDER_GROUPS, 'GENDER', GENDER),
      new RegexOptional(new RegexConcat(new RegexLeaf(1, 'EMPTY', '(empty)'), RegexLeaf.spaceOneOrMore())),
      new RegexLeaf(1, 'PORTION', '(members?|attributes?|fields?|methods?|circles?|circled?|stereotypes?)'),
      RegexLeaf.end(),
    );
  }

  /** @see CommandHideShowByGender.java:106-150 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const shown = arg.get('COMMAND', 0)!.toLowerCase() === 'show' ? 'Showing the ' : 'Hiding the ';
    const empty = arg.get('EMPTY', 0) === undefined ? '' : 'empty ';
    const portion = PORTION_NAMES.get(arg.get('PORTION', 0)!.toLowerCase().slice(0, 3)) ?? 'fields';
    return `${shown}${empty}${portion}${genderClause(genderOf(arg))}`;
  }

  /** @see CommandHideShowByGender.java:152-166 */
  protected override executeArg(
    diagram: S,
    _location: LineLocation | undefined,
    _arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    const unported = UNPORTED[diagram.getDiagramType()];
    // Code review: `ProtectedCommand` reports this throw as the "send a mail to plantuml@gmail.com" error. Only the state
    // factory registers the command today. Revisit if another engine registers `addCommonCommands1` before the branch
    // is ported.
    if (unported !== undefined) throw new Error(`unported: CommandHideShowByGender.java:${unported}`);

    // Just ignored
    return CommandExecutionResult.ok();
  }
}
