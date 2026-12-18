import type { IRegex } from '../regex/IRegex.js';
import { RegexConcat } from '../regex/RegexConcat.js';
import { RegexLeaf } from '../regex/RegexLeaf.js';
import type { RegexResult } from '../regex/RegexResult.js';
import type { LineLocation } from '../tim/LineLocation.js';
import { CommandExecutionResult } from './CommandExecutionResult.js';
import type { ParserPass } from './ParserPass.js';
import { SingleLineCommand2 } from './SingleLineCommand2.js';

/**
 * `rotate`: accepted for backward compatibility, no effect.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandRotate.java:49-83
 */
export class CommandRotate<S = unknown> extends SingleLineCommand2<S> {
  /** @see CommandRotate.java:55-57 */
  public constructor() {
    super(CommandRotate.getRegexConcat());
  }

  /** @see CommandRotate.java:59-63 */
  static getRegexConcat(): IRegex {
    return RegexConcat.build('CommandRotate', RegexLeaf.start(), new RegexLeaf('rotate'), RegexLeaf.end());
  }

  /** @see CommandRotate.java:65-71 */
  protected override explainArg(): string {
    return "Accepted but ignored: 'rotate' has no effect";
  }

  /** @see CommandRotate.java:73-76 */
  protected override executeArg(
    _diagram: S,
    _location: LineLocation | undefined,
    _arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    return CommandExecutionResult.ok();
  }
}
