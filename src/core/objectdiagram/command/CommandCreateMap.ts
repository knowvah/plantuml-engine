import { ColorType } from '../../abel/ColorType.js';
import type { Entity } from '../../abel/Entity.js';
import { LeafType } from '../../abel/LeafType.js';
import { Link } from '../../abel/Link.js';
import { LinkArg } from '../../abel/LinkArg.js';
import { CommandExecutionResult } from '../../command/CommandExecutionResult.js';
import { CommandMultilines2 } from '../../command/CommandMultilines2.js';
import { MultilinesStrategy } from '../../command/MultilinesStrategy.js';
import type { ParserPass } from '../../command/ParserPass.js';
import { Trim } from '../../command/Trim.js';
import { BodierMap } from '../../cucadiagram/BodierMap.js';
import type { CucaDiagram } from '../../cucadiagram/CucaDiagram.js';
import { LinkDecor } from '../../decoration/LinkDecor.js';
import { LinkType } from '../../decoration/LinkType.js';
import { ColorParser } from '../../klimt/color/ColorParser.js';
import { Lazy } from '../../Lazy.js';
import type { IRegex } from '../../regex/IRegex.js';
import { compileInternal } from '../../regex/Pattern2.js';
import { RegexConcat } from '../../regex/RegexConcat.js';
import { RegexLeaf } from '../../regex/RegexLeaf.js';
import { RegexOptional } from '../../regex/RegexOptional.js';
import type { RegexResult } from '../../regex/RegexResult.js';
import { optional } from '../../stereo/StereotypePattern.js';
import type { LineLocation } from '../../tim/LineLocation.js';
import { OPTIONAL, URL_KEY } from '../../url/UrlBuilder.js';
import type { BlocLines } from '../../utils/BlocLines.js';
import {
  decorationClause,
  type LeafCommandHooks,
  type LeafDiagram,
  leafDisplay,
  setCircledStereotype,
  URL_IGNORED,
} from './leaf-command-support.js';

/** @see CommandCreateMap.java:83-84 */
const END = new Lazy<RegExp>(() => compileInternal('^[%s]*\\}[%s]*$'));

/** @see CommandCreateMap.java:106-108 */
function color(): ColorParser {
  return ColorParser.simpleColor(ColorType.BACK);
}

/** @see CommandCreateMap.java:90-104 */
function getRegexConcat(): IRegex {
  return RegexConcat.build(
    'CommandCreateMap',
    RegexLeaf.start(),
    new RegexLeaf(0, 'TYPE', 'map'),
    RegexLeaf.spaceOneOrMore(),
    new RegexLeaf(2, 'NAME', '(?:[%g]([^%g]+)[%g][%s]+as[%s]+)?([%pLN_.]+)'),
    optional('STEREO'),
    OPTIONAL,
    RegexLeaf.spaceZeroOrMore(),
    color().getRegex(),
    RegexLeaf.spaceZeroOrMore(),
    new RegexOptional(
      new RegexConcat(new RegexLeaf('##'), new RegexLeaf(2, 'LINECOLOR', '(?:\\[(dotted|dashed|bold)\\])?(\\w+)?')),
    ),
    RegexLeaf.spaceZeroOrMore(),
    new RegexLeaf('\\{'),
    RegexLeaf.end(),
  );
}

/** The `key *-> dest` rows. @see CommandCreateMap.java:133-141 */
function linkedClause(rows: BlocLines): string {
  let linked = 0;
  for (const sl of rows) if (BodierMap.getLinkedEntry(sl.getString()) !== undefined) linked++;
  return linked === 0 ? '' : `, of which ${linked}${linked === 1 ? ' is a link' : ' are links'} to other entities`;
}

/** @see CommandCreateMap.java:150-159 */
function lineClause(line0: RegexResult): string {
  const lineColor = line0.get('LINECOLOR', 1);
  const lineStyle = line0.get('LINECOLOR', 0);
  return (
    (lineColor === undefined ? '' : `, line color ${lineColor}`) +
    (lineStyle === undefined ? '' : `, line style ${lineStyle}`) +
    (line0.get(URL_KEY, 0) === undefined ? '' : URL_IGNORED)
  );
}

/** The leaf, or `undefined` when the name is taken. May throw `NoSuchColorException`. @see CommandCreateMap.java:203-237 */
function executeArg0(location: LineLocation | undefined, diagram: LeafDiagram, line0: RegexResult): Entity | undefined {
  const name = line0.get('NAME', 1)!;

  const quark = diagram.quarkInContext(true, diagram.cleanId(name) as string);

  if (quark.getData() !== undefined) return undefined;

  const display = leafDisplay(diagram, line0.get('NAME', 0), name);

  const entity = diagram.reallyCreateLeaf(location, quark, display, LeafType.MAP, undefined);
  setCircledStereotype(entity, line0.get('STEREO', 0));

  const set = diagram.getSkinParam().getIHtmlColorSet();
  let colors = color().getColor(line0.getLazzy('COLOR', 0), set);
  const s = line0.get('LINECOLOR', 1);
  if (s !== undefined) colors = colors.add(ColorType.LINE, set.getColor(s));

  const style = line0.get('LINECOLOR', 0);
  if (style !== undefined) colors = colors.addLegacyStroke(style);

  entity.setColors(colors);

  return entity;
}

/** The link of a `key *-> dest` row, or the command's error. @see CommandCreateMap.java:181-198 */
function addRowLink(
  diagram: LeafDiagram,
  location: LineLocation | undefined,
  entity1: Entity,
  line: string,
  linkStr: string,
): string | undefined {
  const x = line.indexOf(linkStr);
  const key = line.substring(0, x).trim();
  const dest = line.substring(x + linkStr.length).trim();
  const ident2 = diagram.quarkInContext(true, dest);
  const entity2 = ident2.getData();
  if (entity2 === undefined) return 'No such entity ' + ident2.getName();

  const linkType = new LinkType(LinkDecor.ARROW, LinkDecor.NONE);
  const length = linkStr.length - 2;
  const link = new Link(
    location,
    diagram as unknown as CucaDiagram,
    diagram.getSkinParam().getCurrentStyleBuilder(),
    entity1,
    entity2,
    linkType,
    LinkArg.noDisplay(length),
  );
  link.setPortMembers(key, undefined);
  diagram.addLink(link);
  return undefined;
}

/**
 * `map Name {` … `}`: a table of `key => value` rows; a `key *-> dest` row also links its port to `dest`.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/objectdiagram/command/CommandCreateMap.java:79-244
 */
export class CommandCreateMap<S extends LeafDiagram = LeafDiagram> extends CommandMultilines2<S> {
  private readonly hooks: LeafCommandHooks<S>;

  /** @see CommandCreateMap.java:86-88 */
  constructor(hooks: LeafCommandHooks<S> = {}) {
    super(getRegexConcat(), MultilinesStrategy.REMOVE_STARTING_QUOTE, Trim.BOTH, END);
    this.hooks = hooks;
  }

  /** @see CommandCreateMap.java:110-162 */
  protected override explainNow(linesIn: BlocLines): string {
    const lines = linesIn.trim().removeEmptyLines();
    const line0 = this.getStartingPattern().matcher(lines.getFirst()!.getTrimmed().getString());
    if (line0 === undefined) return 'Creating a map';

    const display = line0.get('NAME', 0);
    const shown = display === undefined ? '' : ` displayed as "${display}"`;
    const bodyCount = lines.size() > 2 ? lines.size() - 2 : 0;
    const entries = ` with ${bodyCount}${bodyCount === 1 ? ' entry' : ' entries'}`;
    const linked = linkedClause(lines.subExtract(1, 1));
    return `Creating the map '${line0.get('NAME', 1)!}'${shown}${entries}${linked}${decorationClause(line0)}${lineClause(line0)}`;
  }

  /** @see CommandCreateMap.java:164-201 */
  protected override executeNow(diagram: S, linesIn: BlocLines, _currentPass: ParserPass): CommandExecutionResult {
    const lines = linesIn.trim().removeEmptyLines();
    const line0 = this.getStartingPattern().matcher(lines.getFirst()!.getTrimmed().getString())!;
    const entity1 = executeArg0(lines.getLocation(), diagram, line0);
    if (entity1 === undefined) return CommandExecutionResult.error('Map already exists: ' + line0.get('NAME', 1)!);

    const rows = lines.subExtract(1, 1);
    for (const sl of rows) {
      const line = sl.getString();
      const ok = entity1.getBodier().addFieldOrMethod(line);
      if (!ok) return CommandExecutionResult.error('Map definition should contains key => value');

      const linkStr = BodierMap.getLinkedEntry(line);
      if (linkStr === undefined) continue;
      const error = addRowLink(diagram, rows.getLocation(), entity1, line, linkStr);
      if (error !== undefined) return CommandExecutionResult.error(error);
    }
    this.hooks.onLeaf?.(entity1, line0, diagram);
    return CommandExecutionResult.ok();
  }
}
