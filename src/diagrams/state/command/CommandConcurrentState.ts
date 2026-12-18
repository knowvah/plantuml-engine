import { CommandExecutionResult } from '../../../core/command/CommandExecutionResult.js';
import { ParserPass } from '../../../core/command/ParserPass.js';
import { SingleLineCommand2 } from '../../../core/command/SingleLineCommand2.js';
import type { IRegex } from '../../../core/regex/IRegex.js';
import { RegexConcat } from '../../../core/regex/RegexConcat.js';
import { RegexLeaf } from '../../../core/regex/RegexLeaf.js';
import type { RegexResult } from '../../../core/regex/RegexResult.js';
import { separatorFromChar } from '../../../core/svek/ConcurrentStates.js';
import type { LineLocation } from '../../../core/tim/LineLocation.js';
import type { StateDiagram } from '../StateDiagram.js';
import { stateRecordOf } from '../state-records.js';
import { ownerGroup } from '../state-scopes.js';

/** The separator that draws a horizontal line; `|` draws a vertical one. */
const HORIZONTAL = '-';

/**
 * `--` or `||`: starts a new concurrent region in the open composite state.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandConcurrentState.java:52-96
 */
export class CommandConcurrentState extends SingleLineCommand2<StateDiagram> {
  /** @see CommandConcurrentState.java:56-58 */
  public constructor() {
    super(CommandConcurrentState.getRegexConcat());
  }

  /** @see CommandConcurrentState.java:60-63 */
  override isEligibleFor(pass: ParserPass): boolean {
    return pass === ParserPass.ONE || pass === ParserPass.TWO || pass === ParserPass.THREE;
  }

  /** @see CommandConcurrentState.java:65-69 */
  private static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandConcurrentState',
      RegexLeaf.start(),
      new RegexLeaf(1, 'TYPE', '(--+|\\|\\|+)'),
      RegexLeaf.end(),
    );
  }

  /** @see CommandConcurrentState.java:71-81 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    if (arg.get('TYPE', 0)!.charAt(0) === HORIZONTAL)
      return 'Starting a new concurrent region, separated by a horizontal line';

    return 'Starting a new concurrent region, separated by a vertical line';
  }

  /** @see CommandConcurrentState.java:83-89 */
  protected override executeArg(
    diagram: StateDiagram,
    location: LineLocation | undefined,
    arg: RegexResult,
    currentPass: ParserPass,
  ): CommandExecutionResult {
    const direction = arg.get('TYPE', 0)!.charAt(0);
    recordSeparator(diagram, direction);
    if (diagram.concurrentState(location, direction, currentPass)) return CommandExecutionResult.ok();

    return CommandExecutionResult.error('Error 42');
  }
}

/**
 * PORT-ONLY (D4): the separator on the composite's record, the last one winning. Root has no record.
 * @see ConcurrentStates.java:65-73 (`Separator.fromChar`)
 */
function recordSeparator(diagram: StateDiagram, direction: string): void {
  const owner = ownerGroup(diagram.getCurrentGroup());
  if (owner.isRoot()) return;
  stateRecordOf(diagram.records, owner).concurrentSeparator = separatorFromChar(direction);
}
