import type { IRegex } from '../regex/IRegex.js';
import { RegexConcat } from '../regex/RegexConcat.js';
import { RegexLeaf } from '../regex/RegexLeaf.js';
import type { RegexResult } from '../regex/RegexResult.js';
import type { LineLocation } from '../tim/LineLocation.js';
import { CommandExecutionResult } from './CommandExecutionResult.js';
import { parseInteger } from './java-integer.js';
import type { ParserPass } from './ParserPass.js';
import { SingleLineCommand2 } from './SingleLineCommand2.js';

/**
 * `minwidth N`: parsed, then dropped. Upstream's `setMinwidth` call is commented out (`:80`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandMinwidth.java:49-89
 */
export class CommandMinwidth<S = unknown> extends SingleLineCommand2<S> {
  /** @see CommandMinwidth.java:55-57 */
  public constructor() {
    super(CommandMinwidth.getRegexConcat());
  }

  /** @see CommandMinwidth.java:59-64 */
  static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandMinwidth',
      RegexLeaf.start(),
      new RegexLeaf('minwidth'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf(1, 'VALUE', '(\\d+)'),
      RegexLeaf.end(),
    );
  }

  /** @see CommandMinwidth.java:66-74 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    return (
      `Setting the minimum width of the diagram to ${arg.get('VALUE', 0)!}` +
      ' pixels (currently ignored by the rendering engine)'
    );
  }

  /** @see CommandMinwidth.java:76-82 */
  protected override executeArg(
    _diagram: S,
    _location: LineLocation | undefined,
    arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    parseInteger(arg.get('VALUE', 0)!);
    return CommandExecutionResult.ok();
  }
}
