import { CommandExecutionResult } from '../../command/CommandExecutionResult.js';
import type { ParserPass } from '../../command/ParserPass.js';
import { SingleLineCommand2 } from '../../command/SingleLineCommand2.js';
import type { IRegex } from '../../regex/IRegex.js';
import { RegexConcat } from '../../regex/RegexConcat.js';
import { RegexLeaf } from '../../regex/RegexLeaf.js';
import type { RegexResult } from '../../regex/RegexResult.js';
import type { DiagramType } from '../../TitledDiagram.js';
import type { LineLocation } from '../../tim/LineLocation.js';

/** What tells a `ClassDiagram` apart (`instanceof` upstream, `:121`; the class is not a core type here). */
export interface DiagramTypeOwner {
  getDiagramType(): DiagramType;
}

/** The portion the explanation names. @see CommandHideShowByVisibility.java:101-109 */
function portionName(portion: string): string {
  if (portion.startsWith('met')) return 'methods';
  if (portion.startsWith('mem')) return 'members (fields and methods)';
  return 'fields';
}

/**
 * `hide private members`: hides the class members of some visibilities. It acts on a `ClassDiagram` alone; the class
 * engine does not run this command yet, so `executeArgClass` (`:128-182`) is ported with that move (the class step of
 * issue #300).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandHideShowByVisibility.java:59-189
 */
export class CommandHideShowByVisibility<S extends DiagramTypeOwner = DiagramTypeOwner> extends SingleLineCommand2<S> {
  /** @see CommandHideShowByVisibility.java:65-67 */
  public constructor() {
    super(CommandHideShowByVisibility.getRegexConcat());
  }

  /** @see CommandHideShowByVisibility.java:69-77 */
  static getRegexConcat(): IRegex {
    return RegexConcat.build(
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
  }

  /** @see CommandHideShowByVisibility.java:79-116 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const shown = arg.get('COMMAND', 0)!.toLowerCase() === 'show' ? 'Showing the ' : 'Hiding the ';
    const visibilities = arg
      .get('VISIBILITY', 0)!
      .toLowerCase()
      .split(/[ ,]+/)
      .filter((token) => token !== '');
    const portion = portionName(arg.get('PORTION', 0)!.toLowerCase());
    if (visibilities.length === 0)
      return `${shown}${portion} of classes (no visibility modifier given: ignored at execution)`;
    return `${shown}${visibilities.join(', ')} ${portion} of classes`;
  }

  /** @see CommandHideShowByVisibility.java:118-126 */
  protected override executeArg(
    classDiagram: S,
    _location: LineLocation | undefined,
    _arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    // Code review: `ProtectedCommand` reports this throw as the "send a mail to plantuml@gmail.com" error. Only the state
    // factory registers the command today. Revisit if another engine registers `addCommonCommands1` before the branch
    // is ported.
    if (classDiagram.getDiagramType() === 'CLASS')
      throw new Error('unported: CommandHideShowByVisibility.java:128-141 (the class step of #300)');

    // Just ignored
    return CommandExecutionResult.ok();
  }
}
