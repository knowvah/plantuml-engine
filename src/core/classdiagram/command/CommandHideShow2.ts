import { CommandExecutionResult } from '../../command/CommandExecutionResult.js';
import type { ParserPass } from '../../command/ParserPass.js';
import { SingleLineCommand2 } from '../../command/SingleLineCommand2.js';
import type { CucaDiagram } from '../../cucadiagram/CucaDiagram.js';
import type { IRegex } from '../../regex/IRegex.js';
import { RegexConcat } from '../../regex/RegexConcat.js';
import { RegexLeaf } from '../../regex/RegexLeaf.js';
import type { RegexResult } from '../../regex/RegexResult.js';
import type { LineLocation } from '../../tim/LineLocation.js';

/** The `WHAT` half of the explanation, the same in both commands. @see CommandHideShow2.java:79-83, CommandRemoveRestore.java:78-82 */
export function elementsClause(arg: RegexResult): string {
  const what = arg.get('WHAT', 0)!.trim();
  return what.startsWith('<<') ? ` the elements stereotyped ${what}` : ` the elements matching '${what}'`;
}

/** Only the first letter of `COMMAND` is read. @see CommandHideShow2.java:75-76,97-98 */
function isShow(arg: RegexResult): boolean {
  const tmp = arg.get('COMMAND', 0)!.charAt(0);
  return tmp === 's' || tmp === 'S';
}

/**
 * `hide X` / `show X`: hides or shows whole elements, by name, `$tag`, `*`, `@unlinked` or `<<stereotype>>`. The REGEX
 * form; `UBrexCommandHideShow2` is its Unicode-bracketed sibling.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandHideShow2.java:52-109
 */
export class CommandHideShow2 extends SingleLineCommand2<CucaDiagram> {
  /** @see CommandHideShow2.java:56-58 */
  public constructor() {
    super(CommandHideShow2.getRegexConcat());
  }

  /** @see CommandHideShow2.java:60-66 */
  static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandHideShow2',
      RegexLeaf.start(),
      new RegexLeaf(1, 'COMMAND', '(hide|hide-class|show|show-class)'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf(1, 'WHAT', '([^%s]+|\\<\\<.*\\>\\>)'),
      RegexLeaf.end(),
    );
  }

  /** @see CommandHideShow2.java:68-91 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const suffix = arg.get('COMMAND', 0)!.includes('-') ? " (the '-class' suffix has no specific effect)" : '';
    return `${isShow(arg) ? 'Showing' : 'Hiding'}${elementsClause(arg)}${suffix}`;
  }

  /** @see CommandHideShow2.java:93-102 */
  protected override executeArg(
    diagram: CucaDiagram,
    _location: LineLocation | undefined,
    arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    const what = arg.get('WHAT', 0)!.trim();
    diagram.hideOrShow2(what, isShow(arg));
    return CommandExecutionResult.ok();
  }
}
