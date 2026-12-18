import { CommandExecutionResult } from '../../command/CommandExecutionResult.js';
import type { ParserPass } from '../../command/ParserPass.js';
import { SingleLineCommand2 } from '../../command/SingleLineCommand2.js';
import type { CucaDiagram } from '../../cucadiagram/CucaDiagram.js';
import type { IRegex } from '../../regex/IRegex.js';
import { RegexConcat } from '../../regex/RegexConcat.js';
import { RegexLeaf } from '../../regex/RegexLeaf.js';
import type { RegexResult } from '../../regex/RegexResult.js';
import type { LineLocation } from '../../tim/LineLocation.js';
import { elementsClause } from './CommandHideShow2.js';

/** The word that cancels a previous `remove`. @see CommandRemoveRestore.java:91 */
const RESTORE = 'restore';

/**
 * `remove X` / `restore X`: takes elements out of the diagram, layout included, or cancels that.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandRemoveRestore.java:52-102
 */
export class CommandRemoveRestore extends SingleLineCommand2<CucaDiagram> {
  /** @see CommandRemoveRestore.java:56-58 */
  public constructor() {
    super(CommandRemoveRestore.getRegexConcat());
  }

  /** @see CommandRemoveRestore.java:60-65 */
  static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandRemoveRestore',
      RegexLeaf.start(),
      new RegexLeaf(1, 'COMMAND', '(remove|restore)'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf(1, 'WHAT', '(.+)'),
      RegexLeaf.end(),
    );
  }

  /** @see CommandRemoveRestore.java:67-85 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const restore = arg.get('COMMAND', 0)!.toLowerCase() === RESTORE;
    return `${restore ? 'Restoring' : 'Removing'}${elementsClause(arg)}`;
  }

  /** @see CommandRemoveRestore.java:87-95 */
  protected override executeArg(
    diagram: CucaDiagram,
    _location: LineLocation | undefined,
    arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    const show = arg.get('COMMAND', 0)!.toLowerCase() === RESTORE;
    const what = arg.get('WHAT', 0)!.trim();
    diagram.removeOrRestore(what, show);
    return CommandExecutionResult.ok();
  }
}
