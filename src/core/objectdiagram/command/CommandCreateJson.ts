import { ColorType } from '../../abel/ColorType.js';
import type { Entity } from '../../abel/Entity.js';
import { LeafType } from '../../abel/LeafType.js';
import { CommandControl } from '../../command/CommandControl.js';
import { parseJsonNode } from '../../command/CommandCreateJson.js';
import { CommandExecutionResult } from '../../command/CommandExecutionResult.js';
import { CommandMultilines2, type OpenBlockReader } from '../../command/CommandMultilines2.js';
import { JsonBodyBrackets } from '../../command/JsonBodyBrackets.js';
import type { JsonNode } from '../../command/JsonNode.js';
import { cleanList, MultilinesStrategy } from '../../command/MultilinesStrategy.js';
import { nameAndCode } from '../../command/NameAndCodeParser.js';
import type { ParserPass } from '../../command/ParserPass.js';
import { Trim } from '../../command/Trim.js';
import { ColorParser } from '../../klimt/color/ColorParser.js';
import { Lazy } from '../../Lazy.js';
import type { IRegex } from '../../regex/IRegex.js';
import { compileInternal } from '../../regex/Pattern2.js';
import { RegexConcat } from '../../regex/RegexConcat.js';
import { RegexLeaf } from '../../regex/RegexLeaf.js';
import type { RegexResult } from '../../regex/RegexResult.js';
import { optional } from '../../stereo/StereotypePattern.js';
import type { LineLocation } from '../../tim/LineLocation.js';
import { eventuallyRemoveStartingAndEndingDoubleQuote } from '../../url/Url.js';
import { OPTIONAL, URL_KEY } from '../../url/UrlBuilder.js';
import type { BlocLines } from '../../utils/BlocLines.js';
import {
  decorationClause,
  type LeafCommandHooks,
  type LeafDiagram,
  leafDisplay,
  setCircledStereotype,
  setJson,
  URL_IGNORED,
} from './leaf-command-support.js';

/** @see CommandCreateJson.java:85 */
const STRATEGY = MultilinesStrategy.REMOVE_STARTING_QUOTE;
/** @see CommandCreateJson.java:81-82 */
const END = new Lazy<RegExp>(() => compileInternal('^[%s]*\\}[%s]*$'));

/** @see CommandCreateJson.java:88-100 */
function getRegexConcat(): IRegex {
  return RegexConcat.build(
    'CommandCreateJson',
    RegexLeaf.start(),
    new RegexLeaf(0, 'TYPE', 'json'),
    RegexLeaf.spaceOneOrMore(),
    nameAndCode(),
    optional('STEREO'),
    OPTIONAL,
    RegexLeaf.spaceZeroOrMore(),
    ColorParser.exp1(),
    RegexLeaf.spaceZeroOrMore(),
    new RegexLeaf('\\{'),
    RegexLeaf.end(),
  );
}

/** The body's data, with the block's brackets and then without ("Let's see if wa could ignore external brackets...").
 *  @see CommandCreateJson.java:168-200 */
function getJsonValue(lines: BlocLines): JsonNode | null {
  let sb = '';
  for (const sl of lines.subExtract(1, 1)) sb += sl.getString();
  return parseJsonNode(`{${sb}}`) ?? parseJsonNode(sb);
}

/** The leaf, or `undefined` when the name is taken. May throw `NoSuchColorException`. @see CommandCreateJson.java:202-227 */
function executeArg0(location: LineLocation | undefined, diagram: LeafDiagram, line0: RegexResult): Entity | undefined {
  const idShort = diagram.cleanId(line0.getLazzy('CODE', 0)) as string;

  const quark = diagram.quarkInContext(true, idShort);
  if (quark.getData() !== undefined) return undefined;

  const display = leafDisplay(diagram, line0.getLazzy('DISPLAY', 0), quark.getName());

  const entity = diagram.reallyCreateLeaf(location, quark, display, LeafType.JSON, undefined);
  setCircledStereotype(entity, line0.get('STEREO', 0));

  const s = line0.get('COLOR', 0);
  entity.setSpecificColorTOBEREMOVED(
    ColorType.BACK,
    s === undefined ? undefined : diagram.getSkinParam().getIHtmlColorSet().getColor(s),
  );
  return entity;
}

/**
 * `json Name {` … `}`: a json leaf whose block ends where its data parses. The class form of the functions in
 * `core/command/CommandCreateJson.ts`, which the class and description engines still call (clst D7).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/objectdiagram/command/CommandCreateJson.java:77-234
 */
export class CommandCreateJson<S extends LeafDiagram = LeafDiagram> extends CommandMultilines2<S> {
  private readonly hooks: LeafCommandHooks<S>;

  /** @see CommandCreateJson.java:84-86 */
  constructor(hooks: LeafCommandHooks<S> = {}) {
    super(getRegexConcat(), STRATEGY, Trim.BOTH, END);
    this.hooks = hooks;
  }

  /** @see CommandCreateJson.java:102-139 */
  protected override explainNow(linesIn: BlocLines): string {
    const lines = linesIn.trim().removeEmptyLines();
    const line0 = this.getStartingPattern().matcher(lines.getFirst()!.getTrimmed().getString());
    if (line0 === undefined) return 'Creating a JSON element';

    const idShort = eventuallyRemoveStartingAndEndingDoubleQuote(line0.getLazzy('CODE', 0)!);
    const display = line0.getLazzy('DISPLAY', 0);
    const shown =
      display === undefined ? '' : ` displayed as "${eventuallyRemoveStartingAndEndingDoubleQuote(display)}"`;
    const bodyCount = lines.size() > 2 ? lines.size() - 2 : 0;
    const data = ` with ${bodyCount}${bodyCount === 1 ? ' line' : ' lines'} of JSON data`;
    const url = line0.get(URL_KEY, 0) === undefined ? '' : URL_IGNORED;
    return `Creating the JSON element '${idShort}'${shown}${data}${decorationClause(line0)}${url}`;
  }

  /** @see CommandCreateJson.java:141-157 */
  protected override executeNow(diagram: S, linesIn: BlocLines, _currentPass: ParserPass): CommandExecutionResult {
    const lines = linesIn.trim().removeEmptyLines();
    const line0 = this.getStartingPattern().matcher(lines.getFirst()!.getTrimmed().getString())!;
    const entity1 = executeArg0(lines.getLocation(), diagram, line0);
    if (entity1 === undefined)
      return CommandExecutionResult.error('JSON already exists: ' + line0.getLazzy('CODE', 0)!);

    const json = getJsonValue(lines);

    if (json === null) return CommandExecutionResult.error('Bad data');
    setJson(entity1, json);

    this.hooks.onLeaf?.(entity1, line0, diagram);
    return CommandExecutionResult.ok();
  }

  /** A `}` line closes the block only where the body before it can parse ({@link finalVerification}). */
  override openBlockReader(): OpenBlockReader {
    const staysOpen = super.openBlockReader();
    const body = new JsonBodyBrackets();
    return (added) => {
      const open = staysOpen(added) || !body.canParse();
      for (const line of cleanList(STRATEGY, added)) body.add(line);
      return open;
    };
  }

  /** @see CommandCreateJson.java:159-166 */
  protected override finalVerification(lines: BlocLines): CommandControl {
    const json = getJsonValue(lines);
    if (json === null) return CommandControl.OK_PARTIAL;

    return super.finalVerification(lines);
  }
}
