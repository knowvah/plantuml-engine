import { ColorType } from '../../abel/ColorType.js';
import type { Entity } from '../../abel/Entity.js';
import { LeafType } from '../../abel/LeafType.js';
import { parseJsonNode } from '../../command/CommandCreateJson.js';
import { CommandExecutionResult } from '../../command/CommandExecutionResult.js';
import type { JsonNode } from '../../command/JsonNode.js';
import type { ParserPass } from '../../command/ParserPass.js';
import { SingleLineCommand2 } from '../../command/SingleLineCommand2.js';
import { ColorParser } from '../../klimt/color/ColorParser.js';
import type { IRegex } from '../../regex/IRegex.js';
import { RegexConcat } from '../../regex/RegexConcat.js';
import { RegexLeaf } from '../../regex/RegexLeaf.js';
import { RegexOr } from '../../regex/RegexOr.js';
import type { RegexResult } from '../../regex/RegexResult.js';
import { optional } from '../../stereo/StereotypePattern.js';
import type { LineLocation } from '../../tim/LineLocation.js';
import { OPTIONAL, URL_KEY } from '../../url/UrlBuilder.js';
import {
  decorationClause,
  type LeafCommandHooks,
  type LeafDiagram,
  leafDisplay,
  setCircledStereotype,
  setJson,
  URL_IGNORED,
} from './leaf-command-support.js';

/** The prefix of the six `DATA_*` groups, read with `getLazzy`. @see CommandCreateJsonSingleLine.java:153 */
const DATA = 'DATA_';

/**
 * `DATA_OBJECT` with a lookahead for the `}` it has to end on: without it a line of N `\":` and no `}` is read to its end
 * N times, once per quote that could close the first name.
 * @see CommandCreateJsonSingleLine.java:93
 */
const OBJECT = '(\\{(?=.*\\}$)[%s]*[%g](\\\\[%g]|[^%g])+[%g][%s]*:.*\\})';

/** @see CommandCreateJsonSingleLine.java:77-96 */
function getRegexConcat(): IRegex {
  return RegexConcat.build(
    'CommandCreateJsonSingleLine',
    RegexLeaf.start(),
    new RegexLeaf(0, 'TYPE', 'json'),
    RegexLeaf.spaceOneOrMore(),
    new RegexLeaf(2, 'NAME', '(?:[%g]([^%g]+)[%g][%s]+as[%s]+)?([%pLN_.]+)'),
    optional('STEREO'),
    OPTIONAL,
    RegexLeaf.spaceZeroOrMore(),
    ColorParser.exp1(),
    RegexLeaf.spaceZeroOrMore(),
    new RegexOr(
      new RegexLeaf(1, 'DATA_BOOLEAN', '(true|false)'),
      new RegexLeaf(1, 'DATA_NUMBER', '(-?\\d+)'),
      new RegexLeaf(1, 'DATA_NULL', '(null)'),
      new RegexLeaf(1, 'DATA_STRING', '(".*")'),
      new RegexLeaf(1, 'DATA_ARRAY', '(\\[.*\\])'),
      new RegexLeaf(2, 'DATA_OBJECT', OBJECT),
    ),
    RegexLeaf.end(),
  );
}

/** @see CommandCreateJsonSingleLine.java:151-161 */
function getJsonValue(arg: RegexResult): JsonNode | null {
  return parseJsonNode(arg.getLazzy(DATA, 0)!);
}

/**
 * The leaf, or `undefined` when the name is taken. Unlike the block form, `quarkInContext` gets `false`: a name in
 * another group does not clash. May throw `NoSuchColorException`. @see CommandCreateJsonSingleLine.java:163-187
 */
function executeArg0(location: LineLocation | undefined, diagram: LeafDiagram, line0: RegexResult): Entity | undefined {
  const name = line0.get('NAME', 1)!;

  const quark = diagram.quarkInContext(false, diagram.cleanId(name) as string);
  if (quark.getData() !== undefined) return undefined;

  const display = leafDisplay(diagram, line0.get('NAME', 0), name);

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
 * `json name value`: a json leaf holding one value, object or array written on the line.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/objectdiagram/command/CommandCreateJsonSingleLine.java:69-194
 */
export class CommandCreateJsonSingleLine<S extends LeafDiagram = LeafDiagram> extends SingleLineCommand2<S> {
  private readonly hooks: LeafCommandHooks<S>;

  /** @see CommandCreateJsonSingleLine.java:73-75 */
  public constructor(hooks: LeafCommandHooks<S> = {}) {
    super(getRegexConcat());
    this.hooks = hooks;
  }

  /** @see CommandCreateJsonSingleLine.java:98-133 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const display = arg.get('NAME', 0);
    const shown = display === undefined ? '' : ` displayed as "${display}"`;
    const value = ` with the value ${arg.getLazzy(DATA, 0)!}`;
    const rejected = getJsonValue(arg) === null ? ' (rejected at execution: bad JSON data)' : '';
    const url = arg.get(URL_KEY, 0) === undefined ? '' : URL_IGNORED;
    return `Creating the JSON element '${arg.get('NAME', 1)!}'${shown}${value}${decorationClause(arg)}${rejected}${url}`;
  }

  /** @see CommandCreateJsonSingleLine.java:135-149 */
  protected override executeArg(
    diagram: S,
    location: LineLocation | undefined,
    arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    const entity1 = executeArg0(location, diagram, arg);
    if (entity1 === undefined) return CommandExecutionResult.error('JSON already exists: ' + arg.get('NAME', 1)!);

    const json = getJsonValue(arg);

    if (json === null) return CommandExecutionResult.error('Bad data');
    setJson(entity1, json);

    this.hooks.onLeaf?.(entity1, arg, diagram);
    return CommandExecutionResult.ok();
  }
}
