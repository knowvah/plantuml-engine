import { LeafType } from '../../../core/abel/LeafType.js';
import { CommandExecutionResult } from '../../../core/command/CommandExecutionResult.js';
import { ParserPass } from '../../../core/command/ParserPass.js';
import { SingleLineCommand2 } from '../../../core/command/SingleLineCommand2.js';
import { Display } from '../../../core/klimt/creole/Display.js';
import type { IRegex } from '../../../core/regex/IRegex.js';
import { RegexConcat } from '../../../core/regex/RegexConcat.js';
import { RegexLeaf } from '../../../core/regex/RegexLeaf.js';
import { RegexOr } from '../../../core/regex/RegexOr.js';
import type { RegexResult } from '../../../core/regex/RegexResult.js';
import type { LineLocation } from '../../../core/tim/LineLocation.js';
import type { StateDiagram } from '../StateDiagram.js';
import { stateRecordOf } from '../state-records.js';

/**
 * `A : text`: one more description line in the body of a state, made when it does not exist yet.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandAddField.java:58-118
 */
export class CommandAddField extends SingleLineCommand2<StateDiagram> {
  /** @see CommandAddField.java:60-62 */
  public constructor() {
    super(CommandAddField.getRegexConcat());
  }

  /** @see CommandAddField.java:64-67 */
  override isEligibleFor(pass: ParserPass): boolean {
    return pass === ParserPass.ONE;
  }

  /** @see CommandAddField.java:75-84 */
  private static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandAddField',
      RegexLeaf.start(),
      new RegexOr(new RegexLeaf(1, 'CODE3', '([%pLN_.]+)'), new RegexLeaf(1, 'CODE4', '[%g]([^%g]+)[%g]')),
      RegexLeaf.spaceZeroOrMore(),
      new RegexLeaf(':'),
      RegexLeaf.spaceZeroOrMore(),
      new RegexLeaf(1, 'FIELD', '(.*)'),
      RegexLeaf.end(),
    );
  }

  /** @see CommandAddField.java:86-94 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const code = arg.getLazzy('CODE', 0)!;
    return `Adding the description line "${arg.get('FIELD', 0)!}" to the state '${code}' (created if it does not exist yet)`;
  }

  /** @see CommandAddField.java:96-116 */
  protected override executeArg(
    diagram: StateDiagram,
    location: LineLocation | undefined,
    arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    const codeString = arg.getLazzy('CODE', 0)!;

    const quark =
      diagram.getCurrentGroup().getName() === codeString
        ? diagram.getCurrentGroup().getQuark()
        : diagram.quarkInContext(true, diagram.cleanId(codeString) as string);

    const entity =
      quark.getData() ??
      diagram.reallyCreateLeaf(location, quark, Display.getWithNewlines(quark), LeafType.STATE, undefined);

    const field = arg.get('FIELD', 0)!;

    entity.getBodier().addFieldOrMethod(field);
    (stateRecordOf(diagram.records, entity).description ??= []).push(field);
    return CommandExecutionResult.ok();
  }
}
