import { GroupType } from '../../../core/abel/GroupType.js';
import { CommandExecutionResult } from '../../../core/command/CommandExecutionResult.js';
import { ParserPass } from '../../../core/command/ParserPass.js';
import { SingleLineCommand2 } from '../../../core/command/SingleLineCommand2.js';
import { FRAME } from '../../../core/decoration/symbol/USymbols.js';
import { Display } from '../../../core/klimt/creole/Display.js';
import type { IRegex } from '../../../core/regex/IRegex.js';
import { RegexConcat } from '../../../core/regex/RegexConcat.js';
import { RegexLeaf } from '../../../core/regex/RegexLeaf.js';
import type { RegexResult } from '../../../core/regex/RegexResult.js';
import { Stereotype } from '../../../core/stereo/Stereotype.js';
import { optional } from '../../../core/stereo/StereotypePattern.js';
import type { LineLocation } from '../../../core/tim/LineLocation.js';
import { OPTIONAL } from '../../../core/url/UrlBuilder.js';
import type { StateDiagram } from '../StateDiagram.js';
import {
  addUrl,
  attributesClause,
  codeAndDisplayOfGroup,
  color,
  displayClause,
  getNotNull,
  groupOpening,
  lineColor,
  recordAttributes,
  recordGroup,
  writtenColors,
} from './state-declaration.js';

/**
 * `frame A {` or `frame A begin`: opens a frame around the states that follow.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandCreatePackage2.java:69-199
 */
export class CommandCreatePackage2 extends SingleLineCommand2<StateDiagram> {
  /** @see CommandCreatePackage2.java:73-75 */
  public constructor() {
    super(CommandCreatePackage2.getRegexConcat());
  }

  /** @see CommandCreatePackage2.java:77-80 */
  override isEligibleFor(pass: ParserPass): boolean {
    return pass === ParserPass.ONE || pass === ParserPass.TWO || pass === ParserPass.THREE;
  }

  /** @see CommandCreatePackage2.java:82-108 */
  private static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandCreatePackage2',
      RegexLeaf.start(),
      new RegexLeaf('frame'),
      RegexLeaf.spaceOneOrMore(),
      codeAndDisplayOfGroup(),
      optional('STEREOTYPE'),
      OPTIONAL,
      RegexLeaf.spaceZeroOrMore(),
      color().getRegex(),
      RegexLeaf.spaceZeroOrMore(),
      lineColor(),
      groupOpening(),
      RegexLeaf.end(),
    );
  }

  /** @see CommandCreatePackage2.java:121-154 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const display = displayClause(getNotNull(arg, 'DISPLAY1', 'DISPLAY2'));
    const stereotype = arg.get('STEREOTYPE', 0);
    const stereo = stereotype === undefined ? '' : `, stereotype ${stereotype}`;
    return `Starting the frame '${getNotNull(arg, 'CODE1', 'CODE2')!}'${display}${stereo}${attributesClause(arg)}`;
  }

  /** @see CommandCreatePackage2.java:156-192 */
  protected override executeArg(
    diagram: StateDiagram,
    location: LineLocation | undefined,
    arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    const idShort = getNotNull(arg, 'CODE1', 'CODE2')!;
    const quark = diagram.quarkInContext(true, diagram.cleanId(idShort) as string);
    const created = quark.getData() === undefined;
    const display = getNotNull(arg, 'DISPLAY1', 'DISPLAY2') ?? quark.getName();

    diagram.gotoGroup(location, quark, Display.getWithNewlines(diagram.getPragma(), display), GroupType.PACKAGE, FRAME);
    const p = diagram.getCurrentGroup();
    const stereotype = arg.get('STEREOTYPE', 0);
    if (stereotype !== undefined) p.setStereotype(Stereotype.build(stereotype));

    addUrl(diagram, p, arg);

    p.setColors(writtenColors(diagram, arg));

    // PORT-ONLY (D4). The display is `gotoGroup`'s, which a group already there keeps.
    const record = recordGroup(diagram.records, p);
    if (created) record.display = display;
    recordAttributes(record, arg);
    return CommandExecutionResult.ok();
  }
}
