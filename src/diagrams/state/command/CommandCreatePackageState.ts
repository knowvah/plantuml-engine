import { GroupType } from '../../../core/abel/GroupType.js';
import type { Entity } from '../../../core/abel/Entity.js';
import { Stereotag } from '../../../core/abel/Stereotag.js';
import { addTags } from '../../../core/classdiagram/command/CommandCreateClassMultilines.js';
import { CommandExecutionResult } from '../../../core/command/CommandExecutionResult.js';
import { ParserPass } from '../../../core/command/ParserPass.js';
import { SingleLineCommand2 } from '../../../core/command/SingleLineCommand2.js';
import { Display } from '../../../core/klimt/creole/Display.js';
import type { IRegex } from '../../../core/regex/IRegex.js';
import { RegexConcat } from '../../../core/regex/RegexConcat.js';
import { RegexLeaf } from '../../../core/regex/RegexLeaf.js';
import type { RegexResult } from '../../../core/regex/RegexResult.js';
import { Stereogroup } from '../../../core/stereo/Stereogroup.js';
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
  recordStereogroup,
  STEREOGROUP_KEY,
  tagsClause,
  writtenColors,
} from './state-declaration.js';

/**
 * `state A {` or `state A begin`: opens a composite state, made or muted into a group.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandCreatePackageState.java:70-216
 */
export class CommandCreatePackageState extends SingleLineCommand2<StateDiagram> {
  /** @see CommandCreatePackageState.java:74-76 */
  public constructor() {
    super(CommandCreatePackageState.getRegexConcat());
  }

  /** @see CommandCreatePackageState.java:78-81 */
  override isEligibleFor(pass: ParserPass): boolean {
    return pass === ParserPass.ONE || pass === ParserPass.TWO || pass === ParserPass.THREE;
  }

  /** @see CommandCreatePackageState.java:83-113 */
  private static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandCreatePackageState',
      RegexLeaf.start(),
      new RegexLeaf('state'),
      RegexLeaf.spaceOneOrMore(),
      codeAndDisplayOfGroup(),
      RegexLeaf.spaceZeroOrMore(),
      new RegexLeaf(4, 'TAGS1', Stereotag.pattern() + '?'),
      Stereogroup.optionalStereogroup(),
      new RegexLeaf(4, 'TAGS2', Stereotag.pattern() + '?'),
      RegexLeaf.spaceZeroOrMore(),
      OPTIONAL,
      RegexLeaf.spaceZeroOrMore(),
      color().getRegex(),
      RegexLeaf.spaceZeroOrMore(),
      lineColor(),
      groupOpening(),
      RegexLeaf.end(),
    );
  }

  /** @see CommandCreatePackageState.java:126-164 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const code = getNotNull(arg, 'CODE1', 'CODE2')!;
    const display = displayClause(getNotNull(arg, 'DISPLAY1', 'DISPLAY2'));
    const stereo = Stereogroup.build(arg).isEmpty() ? '' : `, stereotyped ${arg.get(STEREOGROUP_KEY, 0)!}`;
    return `Starting the composite state '${code}'${display}${stereo}${tagsClause(arg)}${attributesClause(arg)}`;
  }

  /** @see CommandCreatePackageState.java:166-209 */
  protected override executeArg(
    diagram: StateDiagram,
    location: LineLocation | undefined,
    arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    const idShort = getNotNull(arg, 'CODE1', 'CODE2')!;
    const quark = diagram.quarkInContext(true, idShort);

    const display = getNotNull(arg, 'DISPLAY1', 'DISPLAY2');

    diagram.gotoGroup(
      location,
      quark,
      Display.getWithNewlines(diagram.getPragma(), display ?? quark.getName()),
      GroupType.STATE,
    );
    const p = diagram.getCurrentGroup();
    if (display !== undefined) p.setDisplay(Display.getWithNewlines(diagram.getPragma(), display));

    const stereogroup = Stereogroup.build(arg);
    p.setStereotype(stereogroup.buildStereotype());

    addUrl(diagram, p, arg);

    const inner = stereogroup.getInnerColors(diagram.getSkinParam().getIHtmlColorSet());
    p.setColors(writtenColors(diagram, arg).mergeWith(inner));

    addTags(p, arg.getLazzy('TAGS', 0));

    recordComposite(diagram, p, arg, display);
    return CommandExecutionResult.ok();
  }
}

/** PORT-ONLY (D4): what the line wrote, for layout. */
function recordComposite(diagram: StateDiagram, p: Entity, arg: RegexResult, display: string | undefined): void {
  const record = recordGroup(diagram.records, p);
  if (display !== undefined) record.display = display;
  recordStereogroup(record, arg);
  recordAttributes(record, arg);
}
