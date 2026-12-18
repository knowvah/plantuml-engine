import type { IRegex } from '../regex/IRegex.js';
import { RegexConcat } from '../regex/RegexConcat.js';
import { RegexLeaf } from '../regex/RegexLeaf.js';
import { RegexOptional } from '../regex/RegexOptional.js';
import type { RegexResult } from '../regex/RegexResult.js';
import type { Pragma } from '../skin/Pragma.js';
import type { LineLocation } from '../tim/LineLocation.js';
import { CommandExecutionResult } from './CommandExecutionResult.js';
import type { ParserPass } from './ParserPass.js';
import { SingleLineCommand2 } from './SingleLineCommand2.js';

/** The `TitledDiagram` members `executeArg` calls. */
export interface PragmaTarget {
  getPragma(): Pragma;
  setUseSmetana(useSmetana: boolean): void;
  setUseElk(useElk: boolean): void;
}

/** The pragma names and values `executeArg` special-cases. @see CommandPragma.java:111-147 */
const SVGSIZE = 'svgsize';
const GRAPHVIZ_DOT = 'graphviz_dot';
const LAYOUT = 'layout';
const JDOT = 'jdot';
const SMETANA = 'smetana';
const ELK = 'elk';

/** The words of an `svgsize` value, split at any blank `%s` accepts. @see CommandPragma.java:105-109 */
function svgSizeWords(value: string): readonly string[] {
  return value.split(/[ \t\r\n\f\u00A0]+/).filter((word) => word !== '');
}

/** The `graphviz_dot` refusal. @see CommandPragma.java:130-136 */
function renamed(layout: string | undefined): CommandExecutionResult {
  const name = layout?.toLowerCase() === JDOT ? SMETANA : String(layout ?? null);
  return CommandExecutionResult.error(
    `This directive has been renamed to '!pragma layout ${name}'. Please update your diagram.`,
  );
}

/**
 * `!pragma NAME [VALUE]`. Two setters have no counterpart in this port, so they are not called: `setUseVizJs` for
 * `layout vizjs` (`:141-142`, no viz.js backend), and `setSvgSize` for `svgsize` (`:117-120`), whose one reader is the
 * character-width hack of `StringBounderSvg.java:61`. `svgsize` defines no pragma upstream either.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandPragma.java:54-154
 */
export class CommandPragma<S extends PragmaTarget = PragmaTarget> extends SingleLineCommand2<S> {
  /** @see CommandPragma.java:60-62 */
  public constructor() {
    super(CommandPragma.getRegexConcat());
  }

  /** @see CommandPragma.java:64-74 */
  static getRegexConcat(): IRegex {
    return RegexConcat.build(
      'CommandPragma',
      RegexLeaf.start(),
      new RegexLeaf('!pragma'),
      RegexLeaf.spaceOneOrMore(),
      new RegexLeaf(1, 'NAME', '([A-Za-z_][A-Za-z_0-9]*)'),
      new RegexOptional(new RegexConcat(RegexLeaf.spaceOneOrMore(), new RegexLeaf(1, 'VALUE', '(.*)'))),
      RegexLeaf.end(),
    );
  }

  /** @see CommandPragma.java:76-103 */
  protected override explainArg(_location: LineLocation | undefined, arg: RegexResult): string {
    const name = arg.get('NAME', 0)!.toLowerCase();
    const value = arg.get('VALUE', 0);
    if (name === SVGSIZE) {
      if (value !== undefined && svgSizeWords(value).length >= 2) return `Setting the SVG size to '${value}'`;
      return 'Setting the SVG size (ignored: two space-separated values are expected)';
    }
    if (name === GRAPHVIZ_DOT)
      return (
        'Selecting the layout engine (rejected at execution: ' +
        "this directive has been renamed to '!pragma layout ...')"
      );
    if (name === LAYOUT && value !== undefined) return `Selecting the '${value}' layout engine`;
    return `Defining the pragma '${name}'${value === undefined ? '' : ` with value '${value}'`}`;
  }

  /** @see CommandPragma.java:111-147 */
  protected override executeArg(
    system: S,
    _location: LineLocation | undefined,
    arg: RegexResult,
    _currentPass: ParserPass,
  ): CommandExecutionResult {
    const name = arg.get('NAME', 0)!.toLowerCase();
    const value = arg.get('VALUE', 0);
    if (name === SVGSIZE) return CommandExecutionResult.ok();

    system.getPragma().define(name, value ?? null);
    const layout = name === LAYOUT ? value?.toLowerCase() : undefined;
    if (layout === SMETANA) system.setUseSmetana(true);
    if (name === GRAPHVIZ_DOT) return renamed(value);
    if (layout === ELK) system.setUseElk(true);
    return CommandExecutionResult.ok();
  }
}
