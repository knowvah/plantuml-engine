import { ColorType } from '../../abel/ColorType.js';
import { LeafType } from '../../abel/LeafType.js';
import { Stereotag } from '../../abel/Stereotag.js';
import { addTags } from '../../classdiagram/command/CommandCreateClassMultilines.js';
import { ColorParser } from '../../klimt/color/ColorParser.js';
import { Display } from '../../klimt/creole/Display.js';
import { splitDisplayLines } from '../../klimt/creole/DisplayNewlines.js';
import { Lazy } from '../../Lazy.js';
import type { IRegex } from '../../regex/IRegex.js';
import { compileInternal } from '../../regex/Pattern2.js';
import { RegexConcat } from '../../regex/RegexConcat.js';
import { RegexLeaf } from '../../regex/RegexLeaf.js';
import type { RegexResult } from '../../regex/RegexResult.js';
import { Stereotype } from '../../stereo/Stereotype.js';
import { optional } from '../../stereo/StereotypePattern.js';
import type { LineLocation } from '../../tim/LineLocation.js';
import type { BlocLines } from '../../utils/BlocLines.js';
import { CommandExecutionResult } from '../CommandExecutionResult.js';
import { CommandMultilines2 } from '../CommandMultilines2.js';
import { MultilinesStrategy } from '../MultilinesStrategy.js';
import type { ParserPass } from '../ParserPass.js';
import { SingleLineCommand2 } from '../SingleLineCommand2.js';
import { Trim } from '../Trim.js';
import { type NoteCommandHooks, noteDecorationClause, type NoteDiagram, textClause } from './note-command-support.js';
import type { SingleMultiFactoryCommand } from './SingleMultiFactoryCommand.js';

/** The end of both patterns: `CODE`, `TAGS`, `STEREO`, `COLOR`. @see CommandFactoryNote.java:87-92,105-110 */
function codeAndDecoration(): IRegex[] {
  return [
    new RegexLeaf(1, 'CODE', '([%pLN_.]+)'),
    RegexLeaf.spaceZeroOrMore(),
    new RegexLeaf(4, 'TAGS', Stereotag.pattern() + '?'),
    optional('STEREO'),
    ColorParser.exp1(),
    RegexLeaf.end(),
  ];
}

/** @see CommandFactoryNote.java:81-93 */
function multiLine(): IRegex {
  return RegexConcat.build(
    'CommandFactoryNotemulti',
    RegexLeaf.start(),
    new RegexLeaf('note'),
    RegexLeaf.spaceOneOrMore(),
    new RegexLeaf('as'),
    RegexLeaf.spaceOneOrMore(),
    ...codeAndDecoration(),
  );
}

/** @see CommandFactoryNote.java:95-111 */
function singleLine(): IRegex {
  return RegexConcat.build(
    'CommandFactoryNotesingle',
    RegexLeaf.start(),
    new RegexLeaf('note'),
    RegexLeaf.spaceOneOrMore(),
    new RegexLeaf('[%g]'),
    new RegexLeaf(1, 'DISPLAY', '([^%g]+)'),
    new RegexLeaf('[%g]'),
    RegexLeaf.spaceOneOrMore(),
    new RegexLeaf('as'),
    RegexLeaf.spaceOneOrMore(),
    ...codeAndDecoration(),
  );
}

/** @see CommandFactoryNote.java:140-141 */
const END = new Lazy<RegExp>(() => compileInternal('^[%s]*end[%s]?note$'));

/** @see CommandFactoryNote.java:180-202 */
function explainInternal(arg: RegexResult, contentClause: string): string {
  return `Creating the named note '${arg.get('CODE', 0)!}'${contentClause}${noteDecorationClause(arg)}`;
}

/** The note's text, parsed and as written. */
interface NoteText {
  readonly display: Display;
  readonly lines: readonly string[];
}

/**
 * `note "text" as N`, and the block `note as N` … `end note`: a note leaf with a name, on no entity.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNote.java:71-229
 */
export class CommandFactoryNote<S extends NoteDiagram = NoteDiagram> implements SingleMultiFactoryCommand<S> {
  private readonly hooks: NoteCommandHooks<S>;

  /** Upstream's is the private constructor of `ME`; the hooks need an instance per factory. @see CommandFactoryNote.java:75-79 */
  constructor(hooks: NoteCommandHooks<S> = {}) {
    this.hooks = hooks;
  }

  /** @see CommandFactoryNote.java:113-138 */
  createSingleLine(): SingleLineCommand2<S> {
    const execute = this.executeInternal.bind(this);
    return new (class extends SingleLineCommand2<S> {
      protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
        return explainInternal(arg, ` labelled "${arg.get('DISPLAY', 0)!}"`);
      }

      protected override executeArg(
        diagram: S,
        location: LineLocation | undefined,
        arg: RegexResult,
        _currentPass: ParserPass,
      ): CommandExecutionResult {
        const written = arg.get('DISPLAY', 0)!;
        const display = Display.getWithNewlines(diagram.getPragma(), written);
        return execute(location, diagram, arg, { display, lines: splitDisplayLines(written).lines });
      }
    })(singleLine());
  }

  /** @see CommandFactoryNote.java:143-178 */
  createMultiLine(_withBracket: boolean): CommandMultilines2<S> {
    const execute = this.executeInternal.bind(this);
    return new (class extends CommandMultilines2<S> {
      protected override explainNow(lines: BlocLines): string {
        const line0 = this.getStartingPattern().matcher(lines.getFirst()!.getTrimmed().getString());
        return line0 === undefined ? 'Creating a named note' : explainInternal(line0, textClause(lines));
      }

      protected override executeNow(diagram: S, linesIn: BlocLines, _currentPass: ParserPass): CommandExecutionResult {
        const line0 = this.getStartingPattern().matcher(linesIn.getFirst()!.getTrimmed().getString())!;
        // `expandsNewline(false)` returns `this` (BlocLines.java:80-82).
        const lines = linesIn.subExtract(1, 1).removeEmptyColumns();
        const text = { display: lines.toDisplay(), lines: lines.asList() };
        return execute(lines.getLocation(), diagram, line0, text);
      }
    })(multiLine(), MultilinesStrategy.KEEP_STARTING_QUOTE, Trim.BOTH, END);
  }

  /** @see CommandFactoryNote.java:204-227 */
  private executeInternal(
    location: LineLocation | undefined,
    diagram: S,
    arg: RegexResult,
    text: NoteText,
  ): CommandExecutionResult {
    const idShort = arg.get('CODE', 0)!;
    const quark = diagram.quarkInContext(false, diagram.cleanId(idShort) as string);

    if (quark.getData() !== undefined) return CommandExecutionResult.error('Note already created: ' + quark.getName());

    const entity = diagram.reallyCreateLeaf(location, quark, text.display, LeafType.NOTE, undefined);

    const s = arg.get('COLOR', 0);
    entity.setSpecificColorTOBEREMOVED(
      ColorType.BACK,
      s === undefined ? undefined : diagram.getSkinParam().getIHtmlColorSet().getColor(s),
    );
    const stereotypeString = arg.get('STEREO', 0);
    if (stereotypeString !== undefined) entity.setStereotype(Stereotype.build(stereotypeString));

    addTags(entity, arg.get('TAGS', 0));
    this.hooks.onNote?.({ note: entity, lines: text.lines, ...(s === undefined ? {} : { color: s }) }, diagram);
    return CommandExecutionResult.ok();
  }
}
