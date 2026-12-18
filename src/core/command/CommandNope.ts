import type { IRegex } from '../regex/IRegex.js';
import { RegexConcat } from '../regex/RegexConcat.js';
import { RegexLeaf } from '../regex/RegexLeaf.js';
import type { RegexResult } from '../regex/RegexResult.js';
import type { LineLocation } from '../tim/LineLocation.js';
import { CommandExecutionResult } from './CommandExecutionResult.js';
import type { ParserPass } from './ParserPass.js';
import { SingleLineCommand2 } from './SingleLineCommand2.js';

/**
 * A blank line: accepted, no effect. `explainArg` is upstream's `null`, the base class's answer.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandNope.java:49-83
 */
export class CommandNope<S = unknown> extends SingleLineCommand2<S> {
  /** @see CommandNope.java:55-57 */
  public constructor() {
    super(CommandNope.getRegexConcat());
  }

  /** @see CommandNope.java:59-63 */
  static getRegexConcat(): IRegex {
    return RegexConcat.build('CommandNope', RegexLeaf.start(), RegexLeaf.spaceZeroOrMore(), RegexLeaf.end());
  }

  /** @see CommandNope.java:72-76 */
  protected override executeArg(
    _diagram: S,
    _location: LineLocation | undefined,
    _arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    return CommandExecutionResult.ok();
  }
}
