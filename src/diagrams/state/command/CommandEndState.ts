import { CommandExecutionResult } from '../../../core/command/CommandExecutionResult.js';
import { ParserPass } from '../../../core/command/ParserPass.js';
import { SingleLineCommand2 } from '../../../core/command/SingleLineCommand2.js';
import type { IRegex } from '../../../core/regex/IRegex.js';
import { RegexConcat } from '../../../core/regex/RegexConcat.js';
import { RegexLeaf } from '../../../core/regex/RegexLeaf.js';
import type { RegexResult } from '../../../core/regex/RegexResult.js';
import type { LineLocation } from '../../../core/tim/LineLocation.js';
import type { StateDiagram } from '../StateDiagram.js';

/**
 * `}`, `end state` or `endstate`: closes the composite state or the frame opened last.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandEndState.java:53-97
 */
export class CommandEndState extends SingleLineCommand2<StateDiagram> {
  /** @see CommandEndState.java:57-59 */
  public constructor() {
    super(CommandEndState.getRegexConcat());
  }

  /** @see CommandEndState.java:61-64 */
  override isEligibleFor(pass: ParserPass): boolean {
    return pass === ParserPass.ONE || pass === ParserPass.TWO || pass === ParserPass.THREE;
  }

  /** @see CommandEndState.java:66-70 */
  private static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandEndState',
      RegexLeaf.start(),
      new RegexLeaf(1, '(end[%s]?state|\\})'),
      RegexLeaf.end(),
    );
  }

  /** @see CommandEndState.java:72-79 */
  protected override explainArg(_location: LineLocation | undefined, _arg: RegexResult): string {
    return 'Closing the current composite state';
  }

  /** The `null` test is dropped: `getCurrentGroup()` is never `undefined` here. @see CommandEndState.java:81-90 */
  protected override executeArg(
    diagram: StateDiagram,
    _location: LineLocation | undefined,
    _arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    if (diagram.getCurrentGroup().isRoot()) return CommandExecutionResult.error('No inner state defined');

    diagram.endGroup();
    return CommandExecutionResult.ok();
  }
}
