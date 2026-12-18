import type { Colors } from '../../abel/Colors.js';
import { ColorType } from '../../abel/ColorType.js';
import type { Entity } from '../../abel/Entity.js';
import { LeafType } from '../../abel/LeafType.js';
import { Link } from '../../abel/Link.js';
import { LinkArg } from '../../abel/LinkArg.js';
import { fromString, Position, withRankdir } from '../../abel/Position.js';
import { Stereotag } from '../../abel/Stereotag.js';
import { addTags } from '../../classdiagram/command/CommandCreateClassMultilines.js';
import type { CucaDiagram } from '../../cucadiagram/CucaDiagram.js';
import { LinkDecor } from '../../decoration/LinkDecor.js';
import { LinkType } from '../../decoration/LinkType.js';
import { ColorParser } from '../../klimt/color/ColorParser.js';
import { Display } from '../../klimt/creole/Display.js';
import { splitDisplayLines } from '../../klimt/creole/DisplayNewlines.js';
import { Lazy } from '../../Lazy.js';
import type { IRegex } from '../../regex/IRegex.js';
import { compileInternal } from '../../regex/Pattern2.js';
import { RegexConcat } from '../../regex/RegexConcat.js';
import { RegexLeaf } from '../../regex/RegexLeaf.js';
import { RegexOr } from '../../regex/RegexOr.js';
import type { RegexResult } from '../../regex/RegexResult.js';
import { NoteColorParam } from '../../skin/ColorParam.js';
import { PragmaKey } from '../../skin/PragmaKey.js';
import { Stereotype } from '../../stereo/Stereotype.js';
import { optional } from '../../stereo/StereotypePattern.js';
import type { LineLocation } from '../../tim/LineLocation.js';
import { eventuallyRemoveStartingAndEndingDoubleQuote, type Url } from '../../url/Url.js';
import { OPTIONAL, URL_KEY, UrlBuilder } from '../../url/UrlBuilder.js';
import { UrlMode } from '../../url/UrlMode.js';
import type { BlocLines } from '../../utils/BlocLines.js';
import { CommandExecutionResult } from '../CommandExecutionResult.js';
import { CommandMultilines2 } from '../CommandMultilines2.js';
import { MultilinesStrategy } from '../MultilinesStrategy.js';
import type { ParserPass } from '../ParserPass.js';
import { SingleLineCommand2 } from '../SingleLineCommand2.js';
import { Trim } from '../Trim.js';
import {
  type NoteCommandHooks,
  noteDecorationClause,
  type NoteDiagram,
  type NoteRecord,
  textClause,
} from './note-command-support.js';
import type { SingleMultiFactoryCommand } from './SingleMultiFactoryCommand.js';

/** The `topurl` skin parameter. @see CommandFactoryNoteOnEntity.java:257 */
const TOP_URL_KEY = 'topurl';

/** @see CommandFactoryNoteOnEntity.java:123-125 */
function color(): ColorParser {
  return ColorParser.simpleColor(ColorType.BACK);
}

/**
 * What the three patterns share: `note <position> [of X] [$tags] [<<stereo>>] [$tags] [#color] [[[url]]]`. Each adds
 * its own end. @see CommandFactoryNoteOnEntity.java:98-114,129-147,153-171
 */
function head(partialPattern: IRegex): IRegex[] {
  return [
    RegexLeaf.start(),
    new RegexLeaf('note'),
    RegexLeaf.spaceOneOrMore(),
    new RegexLeaf(1, 'POSITION', '(right|left|top|bottom)'),
    new RegexOr(
      new RegexConcat(RegexLeaf.spaceOneOrMore(), new RegexLeaf('of'), RegexLeaf.spaceOneOrMore(), partialPattern),
      new RegexLeaf(''),
    ),
    RegexLeaf.spaceZeroOrMore(),
    new RegexLeaf(4, 'TAGS1', Stereotag.pattern() + '?'),
    optional('STEREO'),
    new RegexLeaf(4, 'TAGS2', Stereotag.pattern() + '?'),
    RegexLeaf.spaceZeroOrMore(),
    color().getRegex(),
    RegexLeaf.spaceZeroOrMore(),
    OPTIONAL,
  ];
}

/** @see CommandFactoryNoteOnEntity.java:97-121 */
function getRegexConcatSingleLine(key: string, partialPattern: IRegex): IRegex {
  return RegexConcat.build(
    `CommandFactoryNoteOnEntity${key}single`,
    ...head(partialPattern),
    RegexLeaf.spaceZeroOrMore(),
    new RegexLeaf(':'),
    RegexLeaf.spaceZeroOrMore(),
    new RegexLeaf(1, 'NOTE', '(.*)'),
    RegexLeaf.end(),
  );
}

/** @see CommandFactoryNoteOnEntity.java:127-174 */
function getRegexConcatMultiLine(key: string, partialPattern: IRegex, withBracket: boolean): IRegex {
  const bracket = withBracket ? [RegexLeaf.spaceZeroOrMore(), new RegexLeaf('\\{')] : [];
  return RegexConcat.build(
    `CommandFactoryNoteOnEntity${key}multi${String(withBracket)}`,
    ...head(partialPattern),
    ...bracket,
    RegexLeaf.end(),
  );
}

/** @see CommandFactoryNoteOnEntity.java:212-213 */
const END = new Lazy<RegExp>(() => compileInternal('^[%s]*(end[%s]?note)$'));

/** @see CommandFactoryNoteOnEntity.java:215-216 */
const END_WITH_BRACKET = new Lazy<RegExp>(() => compileInternal('^(\\})$'));

/** @see CommandFactoryNoteOnEntity.java:273-306 */
function explainInternal(line0: RegexResult, contentClause: string): string {
  const code = line0.get('CODE', 0);
  const host = code === undefined ? 'the last entity' : `'${eventuallyRemoveStartingAndEndingDoubleQuote(code)}'`;
  return `Adding a note on the ${line0.get('POSITION', 0)!} of ${host}${contentClause}${noteDecorationClause(line0)}`;
}

/** The note's text, parsed and as written, and the block form's url. */
interface NoteBody {
  readonly display: Display;
  readonly lines: readonly string[];
  readonly url?: Url | undefined;
}

/** The entity the note goes on, or the command's error. @see CommandFactoryNoteOnEntity.java:311-323 */
function hostOf(diagram: NoteDiagram, line0: RegexResult): Entity | string {
  const idShort = diagram.cleanId(line0.get('CODE', 0));
  if (idShort === undefined) return diagram.getLastEntity() ?? 'Nothing to note to';
  return diagram.quarkInContext(true, idShort).getData() ?? 'Not known: ' + idShort;
}

/** The dashed link between the note and its host: its ends and length follow the side. @see CommandFactoryNoteOnEntity.java:355-374 */
function noteLink(
  location: LineLocation | undefined,
  diagram: NoteDiagram,
  cl1: Entity,
  note: Entity,
  position: Position,
): Link {
  const type = new LinkType(LinkDecor.NONE, LinkDecor.NONE).goDashed();
  const fromHost = position === Position.RIGHT || position === Position.BOTTOM;
  const beside = position === Position.RIGHT || position === Position.LEFT;
  const link = new Link(
    location,
    diagram as unknown as CucaDiagram,
    diagram.getSkinParam().getCurrentStyleBuilder(),
    fromHost ? cl1 : note,
    fromHost ? note : cl1,
    type,
    LinkArg.noDisplay(beside ? 1 : 2),
  );
  if (beside) link.setHorizontalSolitary(true);
  return link;
}

/** The written colours, then the stereotype's note skin parameters. May throw `NoSuchColorException`.
 *  @see CommandFactoryNoteOnEntity.java:327-335 */
function colorsOf(diagram: NoteDiagram, line0: RegexResult, stereotype: Stereotype | undefined): Colors {
  const colors = color().getColor(line0.getLazzy('COLOR', 0), diagram.getSkinParam().getIHtmlColorSet());
  if (stereotype === undefined) return colors;
  const { noteBackground, noteBorder } = NoteColorParam;
  return colors.applyStereotypeForNote(stereotype, diagram.getSkinParam(), noteBackground, noteBorder);
}

/** PORT-ONLY, retires with the AST projections (#303): what {@link NoteCommandHooks} is handed. */
function recordOf(line0: RegexResult, host: Entity, note: Entity, body: NoteBody): NoteRecord {
  const written = line0.get('COLOR', 0);
  const url = body.url === undefined ? undefined : line0.get(URL_KEY, 0);
  return {
    note,
    host,
    position: fromString(line0.get('POSITION', 0)!),
    implicitHost: line0.get('CODE', 0) === undefined,
    lines: body.lines,
    ...(written === undefined ? {} : { color: written }),
    ...(url === undefined ? {} : { url }),
  };
}

/**
 * `note left of X : text`, the block closed by `end note` and the block in braces: a note leaf `GMN<n>` and its dashed
 * link to `X`, or to the last entity.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnEntity.java:83-379
 */
export class CommandFactoryNoteOnEntity<S extends NoteDiagram = NoteDiagram> implements SingleMultiFactoryCommand<S> {
  private readonly partialPattern: IRegex;
  private readonly key: string;
  private readonly selectedPass: ParserPass;
  private readonly hooks: NoteCommandHooks<S>;

  /** @see CommandFactoryNoteOnEntity.java:91-95 */
  constructor(key: string, partialPattern: IRegex, selectedPass: ParserPass, hooks: NoteCommandHooks<S> = {}) {
    this.partialPattern = partialPattern;
    this.key = key;
    this.selectedPass = selectedPass;
    this.hooks = hooks;
  }

  /** @see CommandFactoryNoteOnEntity.java:176-210 */
  createSingleLine(): SingleLineCommand2<S> {
    const selectedPass = this.selectedPass;
    const execute = this.executeInternal.bind(this);
    return new (class extends SingleLineCommand2<S> {
      protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
        const url = arg.get(URL_KEY, 0) === undefined ? '' : ' (the URL is currently ignored)';
        return explainInternal(arg, ` labelled "${arg.get('NOTE', 0)!}"`) + url;
      }

      protected override executeArg(
        diagram: S,
        location: LineLocation | undefined,
        arg: RegexResult,
        _currentPass: ParserPass,
      ): CommandExecutionResult {
        const written = arg.get('NOTE', 0)!;
        const display = Display.getWithNewlines(diagram.getPragma(), written);
        return execute(location, arg, diagram, { display, lines: splitDisplayLines(written).lines });
      }

      override isEligibleFor(pass: ParserPass): boolean {
        return selectedPass === pass;
      }
    })(getRegexConcatSingleLine(this.key, this.partialPattern));
  }

  /** @see CommandFactoryNoteOnEntity.java:218-271 */
  createMultiLine(withBracket: boolean): CommandMultilines2<S> {
    const selectedPass = this.selectedPass;
    const execute = this.executeInternal.bind(this);
    const starting = getRegexConcatMultiLine(this.key, this.partialPattern, withBracket);
    return new (class extends CommandMultilines2<S> {
      protected override explainNow(lines: BlocLines): string {
        const line0 = this.getStartingPattern().matcher(lines.getFirst()!.getTrimmed().getString());
        if (line0 === undefined) return 'Adding a note';

        const url = line0.get(URL_KEY, 0) === undefined ? '' : ', with a URL link';
        return explainInternal(line0, textClause(lines)) + url;
      }

      protected override executeNow(system: S, linesIn: BlocLines, _currentPass: ParserPass): CommandExecutionResult {
        const line0 = this.getStartingPattern().matcher(linesIn.getFirst()!.getTrimmed().getString())!;
        // `expandsNewline(false)` returns `this` (BlocLines.java:80-82).
        const lines = linesIn.subExtract(1, 1).removeEmptyColumns();
        const display = lines.toDisplay();

        let url: Url | undefined;
        const written = line0.get(URL_KEY, 0);
        if (written !== undefined) {
          const urlBuilder = new UrlBuilder(system.getSkinParam().getValue(TOP_URL_KEY), UrlMode.STRICT);
          url = urlBuilder.getUrl(written) ?? undefined;
        }

        return execute(lines.getLocation(), line0, system, { display, lines: lines.asList(), url });
      }

      override isEligibleFor(pass: ParserPass): boolean {
        return selectedPass === pass;
      }
    })(starting, MultilinesStrategy.KEEP_STARTING_QUOTE, Trim.BOTH, withBracket ? END_WITH_BRACKET : END);
  }

  /** @see CommandFactoryNoteOnEntity.java:308-377 */
  private executeInternal(
    location: LineLocation | undefined,
    line0: RegexResult,
    diagram: S,
    body: NoteBody,
  ): CommandExecutionResult {
    const cl1 = hostOf(diagram, line0);
    if (typeof cl1 === 'string') return CommandExecutionResult.error(cl1);

    const position = withRankdir(fromString(line0.get('POSITION', 0)!), diagram.getSkinParam().getRankdir());
    const stereotype = Stereotype.build(line0.get('STEREO', 0));
    const colors = colorsOf(diagram, line0, stereotype);

    if (diagram.getPragma().isTrue(PragmaKey.KERMOR) && cl1.isGroup()) {
      cl1.addNote(body.display, position, colors);
      return CommandExecutionResult.ok();
    }

    const tmp = diagram.getUniqueSequence('GMN');
    const quark = diagram.quarkInContext(true, tmp);
    const note = diagram.reallyCreateLeaf(location, quark, body.display, LeafType.NOTE, undefined);

    if (stereotype !== undefined) note.setStereotype(stereotype);

    note.setColors(colors);
    if (body.url !== undefined) note.addUrl(body.url);

    addTags(note, line0.getLazzy('TAGS', 0));

    diagram.addLink(noteLink(location, diagram, cl1, note, position));
    this.hooks.onNote?.(recordOf(line0, cl1, note, body), diagram);
    return CommandExecutionResult.ok();
  }
}
