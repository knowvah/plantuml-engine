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
 * `page 2x3`: the grid of pages a PNG export is split into. `setSplitPagesHorizontal`/`Vertical` (`:97-98`) have no
 * member to land on here: their one reader is the PNG splitter (`PSystemUtils.java:177`), which an SVG never reaches.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandPage.java:49-107
 */
export class CommandPage<S = unknown> extends SingleLineCommand2<S> {
  /** @see CommandPage.java:55-57 */
  public constructor() {
    super(CommandPage.getRegexConcat());
  }

  /**
   * Upstream's `(\d+)[%s]*x*[%s]*(\d+)$`, with what separates the two numbers spelled out: a separator after the whole
   * first number, or the last digit taken from it (`page 12` is 1 x 2). The same lines match with the same groups;
   * spelled as upstream, a line of N digits that does not match is read N^2 times.
   * @see CommandPage.java:59-68
   */
  static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandPage',
      RegexLeaf.start(),
      new RegexLeaf('page'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf(1, 'NB1', '(\\d+)'),
      new RegexLeaf('(?:(?!\\d)[%s]*x*[%s]*|(?=\\d$))'),
      new RegexLeaf(1, 'NB2', '(\\d+)'),
      RegexLeaf.end(),
    );
  }

  /** @see CommandPage.java:70-86 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const horizontal = arg.get('NB1', 0)!;
    const vertical = arg.get('NB2', 0)!;
    const rejected = /^0+$/.test(horizontal) || /^0+$/.test(vertical);
    return (
      `Splitting the diagram into ${horizontal} x ${vertical} pages (${horizontal} horizontally, ` +
      `${vertical} vertically)${rejected ? ' (rejected at execution: arguments must be positive)' : ''}`
    );
  }

  /** @see CommandPage.java:88-100 */
  protected override executeArg(
    _system: S,
    _location: LineLocation | undefined,
    arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    const horizontal = parseInteger(arg.get('NB1', 0)!);
    const vertical = parseInteger(arg.get('NB2', 0)!);
    if (horizontal <= 0 || vertical <= 0) return CommandExecutionResult.error('Argument must be positive');

    return CommandExecutionResult.ok();
  }
}
