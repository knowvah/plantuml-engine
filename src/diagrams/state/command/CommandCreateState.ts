import type { Entity } from '../../../core/abel/Entity.js';
import { isNormal } from '../../../core/abel/EntityPosition.js';
import { LeafType } from '../../../core/abel/LeafType.js';
import { Stereotag } from '../../../core/abel/Stereotag.js';
import { addTags } from '../../../core/classdiagram/command/CommandCreateClassMultilines.js';
import { CommandExecutionResult } from '../../../core/command/CommandExecutionResult.js';
import { ParserPass } from '../../../core/command/ParserPass.js';
import { SingleLineCommand2 } from '../../../core/command/SingleLineCommand2.js';
import { Display } from '../../../core/klimt/creole/Display.js';
import type { IRegex } from '../../../core/regex/IRegex.js';
import { RegexConcat } from '../../../core/regex/RegexConcat.js';
import { RegexLeaf } from '../../../core/regex/RegexLeaf.js';
import { RegexOptional } from '../../../core/regex/RegexOptional.js';
import { RegexOr } from '../../../core/regex/RegexOr.js';
import type { RegexResult } from '../../../core/regex/RegexResult.js';
import { Stereogroup } from '../../../core/stereo/Stereogroup.js';
import type { LineLocation } from '../../../core/tim/LineLocation.js';
import { OPTIONAL } from '../../../core/url/UrlBuilder.js';
import type { StateDiagram } from '../StateDiagram.js';
import { stateRecordOf, stereogroupKind } from '../state-records.js';
import {
  addUrl,
  attributesClause,
  color,
  displayClause,
  lineColor,
  recordAttributes,
  recordStereogroup,
  STEREOGROUP_KEY,
  tagsClause,
  writtenColors,
} from './state-declaration.js';

/** `code as "display"`, `"display" as code`, `code`, or a quoted code. @see CommandCreateState.java:89-103 */
function codeAndDisplay(): IRegex {
  return new RegexOr(
    new RegexConcat(
      new RegexLeaf(1, 'CODE1', '([%pLN_.]+)'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf('as'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf(1, 'DISPLAY1', '[%g]([^%g]+)[%g]'),
    ),
    new RegexConcat(
      new RegexLeaf(1, 'DISPLAY2', '[%g]([^%g]+)[%g]'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf('as'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf(1, 'CODE2', '([%pLN_.]+)'),
    ),
    new RegexLeaf(1, 'CODE3', '([%pLN_.]+)'),
    new RegexLeaf(1, 'CODE4', '[%g]([^%g]+)[%g]'),
  );
}

/**
 * `state A`, with its display, tags, stereotypes, url, colours and one description line.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandCreateState.java:71-253
 */
export class CommandCreateState extends SingleLineCommand2<StateDiagram> {
  /** @see CommandCreateState.java:75-77 */
  public constructor() {
    super(CommandCreateState.getRegexConcat());
  }

  /** @see CommandCreateState.java:79-82 */
  override isEligibleFor(pass: ParserPass): boolean {
    return pass === ParserPass.ONE || pass === ParserPass.TWO || pass === ParserPass.THREE;
  }

  /** @see CommandCreateState.java:84-121 */
  private static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandCreateState',
      RegexLeaf.start(),
      new RegexLeaf('state'),
      RegexLeaf.spaceOneOrMore(),
      codeAndDisplay(),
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
      RegexLeaf.spaceZeroOrMore(),
      new RegexOptional(
        new RegexConcat(new RegexLeaf(':'), RegexLeaf.spaceZeroOrMore(), new RegexLeaf(1, 'ADDFIELD', '(.*)')),
      ),
      RegexLeaf.end(),
    );
  }

  /** @see CommandCreateState.java:127-176 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const stereogroup = Stereogroup.build(arg);
    const type = stereogroup.getLeafType();
    const pseudo = type === undefined ? '' : ` (pseudo-state type: ${type.toLowerCase().replaceAll('_', ' ')})`;
    const stereo = stereogroup.isEmpty() ? '' : `, stereotyped ${arg.get(STEREOGROUP_KEY, 0)!}${pseudo}`;
    const addField = arg.get('ADDFIELD', 0);
    const field = addField === undefined || addField === '' ? '' : `, with the description line "${addField}"`;
    const display = displayClause(arg.getLazzy('DISPLAY', 0));
    return `Declaring the state '${arg.getLazzy('CODE', 0)!}'${display}${stereo}${tagsClause(arg)}${attributesClause(arg)}${field}`;
  }

  /** @see CommandCreateState.java:178-246 */
  protected override executeArg(
    diagram: StateDiagram,
    location: LineLocation | undefined,
    arg: RegexResult,
    currentPass: ParserPass,
  ): CommandExecutionResult {
    const idShort = arg.getLazzy('CODE', 0)!;

    const quark = diagram.quarkInContext(true, diagram.cleanId(idShort) as string);

    const display = arg.getLazzy('DISPLAY', 0) ?? quark.getName();

    const stereogroup = Stereogroup.build(arg);
    const type = stereogroup.getLeafType() ?? LeafType.STATE;
    if (!diagram.checkConcurrentStateOk(quark))
      return CommandExecutionResult.error(
        `The state ${quark.getName()} has been created in a concurrent state : it cannot be used here.`,
      );

    let ent = quark.getData();
    if (ent === undefined) {
      const shown = Display.getWithNewlines(diagram.getPragma(), display);
      ent = diagram.reallyCreateLeaf(location, quark, shown, type, undefined);
      stateRecordOf(diagram.records, ent, stereogroupKind(stereogroup));
    } else diagram.setLastEntity(ent);

    diagram.ensureParentState(location, quark);

    if (currentPass === ParserPass.ONE) return applyAttributes(diagram, ent, arg, { display, stereogroup });

    return CommandExecutionResult.ok();
  }
}

/** The pass-ONE block. May throw `NoSuchColorException`. @see CommandCreateState.java:206-244 */
function applyAttributes(
  diagram: StateDiagram,
  ent: Entity,
  arg: RegexResult,
  { display, stereogroup }: { readonly display: string; readonly stereogroup: Stereogroup },
): CommandExecutionResult {
  ent.setDisplay(Display.getWithNewlines(diagram.getPragma(), display));
  ent.setStereotype(stereogroup.buildStereotype());

  addUrl(diagram, ent, arg);

  const inner = stereogroup.getInnerColors(diagram.getSkinParam().getIHtmlColorSet());
  ent.setColors(writtenColors(diagram, arg).mergeWith(inner));

  const addFields = arg.get('ADDFIELD', 0);
  if (addFields !== undefined) ent.getBodier().addFieldOrMethod(addFields);

  addTags(ent, arg.getLazzy('TAGS', 0));

  recordState(diagram, ent, arg, display);

  if (ent.getParentContainer()!.isRoot() && !isNormal(ent.getEntityPosition()))
    return CommandExecutionResult.error('You cannot use this stereotype here');

  return CommandExecutionResult.ok();
}

/** PORT-ONLY (D4): what the line wrote, for layout. */
function recordState(diagram: StateDiagram, ent: Entity, arg: RegexResult, display: string): void {
  const record = stateRecordOf(diagram.records, ent);
  record.display = display;
  recordStereogroup(record, arg);
  recordAttributes(record, arg);
  const addFields = arg.get('ADDFIELD', 0);
  if (addFields !== undefined) (record.description ??= []).push(addFields);
}
