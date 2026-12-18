import { CommandExecutionResult } from '../../command/CommandExecutionResult.js';
import type { ParserPass } from '../../command/ParserPass.js';
import { SingleLineCommand2 } from '../../command/SingleLineCommand2.js';
import type { IRegex } from '../../regex/IRegex.js';
import { RegexConcat } from '../../regex/RegexConcat.js';
import { RegexLeaf } from '../../regex/RegexLeaf.js';
import type { RegexResult } from '../../regex/RegexResult.js';
import type { LineLocation } from '../../tim/LineLocation.js';

/** `TitledDiagram#setHideEmptyDescription`: a no-op but on a state diagram (`TitledDiagram.java:465-466`). */
export interface HideEmptyDescriptionTarget {
  setHideEmptyDescription(hideEmptyDescription: boolean): void;
}

/**
 * `hide empty description` / `show empty description`: whether a state without a description draws its second
 * compartment. `CommonCommands#addCommonHides` registers it for every engine.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandHideEmptyDescription.java:52-97
 */
export class CommandHideEmptyDescription<
  S extends HideEmptyDescriptionTarget = HideEmptyDescriptionTarget,
> extends SingleLineCommand2<S> {
  /** @see CommandHideEmptyDescription.java:58-60 */
  public constructor() {
    super(CommandHideEmptyDescription.getRegexConcat());
  }

  /** @see CommandHideEmptyDescription.java:62-69 */
  static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandHideEmptyDescription',
      RegexLeaf.start(),
      new RegexLeaf(1, 'HIDE', '(hide|show)'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf('empty'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf('description'),
      RegexLeaf.end(),
    );
  }

  /** @see CommandHideEmptyDescription.java:71-82 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const hide = arg.get('HIDE', 0)!.toLowerCase() === 'hide';
    return `${hide ? 'Hiding' : 'Showing'} the empty description compartment of states`;
  }

  /** @see CommandHideEmptyDescription.java:84-90 */
  protected override executeArg(
    diagram: S,
    _location: LineLocation | undefined,
    arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    diagram.setHideEmptyDescription(arg.get('HIDE', 0)!.toLowerCase() === 'hide');
    return CommandExecutionResult.ok();
  }
}
