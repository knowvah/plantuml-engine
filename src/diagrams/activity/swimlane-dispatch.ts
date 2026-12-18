/**
 * The lane commands of the activity diagram (swk D1, issue #231). Upstream has one command class per spelling, which
 * differ in their pattern only: both `executeArg`s end in `diagram.swimlane(name, color, label)`, ported once here as
 * {@link swimlane}.
 *
 * Neither handler belongs in `node-dispatch.ts`'s `INSTRUCTION_HANDLERS`: `ActivityDiagram3#swimlane` sets the strategy
 * itself (`ActivityDiagram3.java:89-93`, {@link enterSwimlane}).
 */
import { CommandExecutionResult } from '../../core/command/CommandExecutionResult.js';
import { refuse, type ParseRefusal } from '../../core/parse-refusal.js';
import { COLOR_REGEXP } from '../../core/klimt/color/ColorParser.js';
import { colorOrNeutral } from '../../core/klimt/color/HColorSet.js';
import { displayWithNewlines } from './dispatch-newline-sentinels.js';
import { setCurrentSwimlane, type DispatchResult, type ParseContext } from './dispatch-support.js';
import { enterSwimlane } from './swimlane-strategy.js';

const BAD_COLOR = CommandExecutionResult.badColor();

/** `getColor` throws, so the command answers `badColor()`. @see command/SingleLineCommand2.java:176-180 */
function badColorRefusal(idx: number): ParseRefusal {
  return refuse('execution', idx, idx, BAD_COLOR.getError(), BAD_COLOR.getScore());
}

/** The captures both commands hand to `executeArg`, verbatim. */
export interface SwimlaneArgs {
  readonly name: string;
  readonly color: string | undefined;
  readonly label: string | undefined;
}

/**
 * `executeArg` of both lane commands, then `ActivityDiagram3#swimlane` and `Swimlanes#swimlane`.
 *
 * - The lane's identity is its raw name (`Swimlanes.java:169-172`, `equals`). Its display starts as that name through
 *   `Display.getWithNewlines`, set once, when the lane is created (`Swimlane.java:58-61`).
 * - A label replaces the display (`Swimlane.java:78-80`); a line without one (`Display.NULL`) leaves it alone
 *   (`Swimlanes.java:164-165`).
 * - `COLOR` goes through the throwing `getColor`. Where the jar draws a `No such color` page, the lane stores the #143
 *   neutral, never the raw token.
 * @see net/sourceforge/plantuml/activitydiagram3/command/CommandSwimlane.java:95-102
 * @see net/sourceforge/plantuml/activitydiagram3/command/CommandSwimlane2.java:102-109
 * @see net/sourceforge/plantuml/activitydiagram3/ActivityDiagram3.java:88-97
 * @see net/sourceforge/plantuml/activitydiagram3/ftile/Swimlanes.java:159-177
 */
function swimlane(ctx: ParseContext, idx: number, args: SwimlaneArgs): DispatchResult | ParseRefusal {
  const { name } = args;
  const color = args.color === undefined ? undefined : colorOrNeutral(args.color);
  const label = args.label === undefined ? undefined : displayWithNewlines(ctx.pragma, args.label);
  const forbidden = enterSwimlane(ctx, idx);
  // `getColor` throws before `diagram.swimlane` is called (`CommandSwimlane2.java:105-108`).
  // Code review: a bad colour is one `colorOrNeutral` does not give back. Revisit if it ever rewrites a valid token.
  if (forbidden !== null) return color === args.color ? forbidden : badColorRefusal(idx);
  if (!ctx.swimlaneSet.has(name)) {
    const display = displayWithNewlines(ctx.pragma, name);
    if (display !== name) ctx.swimlaneDisplays.set(name, display);
  }
  setCurrentSwimlane(ctx, name, color);
  if (label !== undefined) ctx.swimlaneDisplays.set(name, label);
  return { idx: idx + 1 };
}

/**
 * `|name|` or `|#colour|name|`, then an optional title. Every capture is verbatim: spaces and a trailing `;` belong to
 * it. The colour keeps its `#`.
 * @see net/sourceforge/plantuml/activitydiagram3/command/CommandSwimlane.java:64-72
 * @see net/sourceforge/plantuml/klimt/color/ColorParser.java:100-102 -- `exp6`
 */
const RE_SWIMLANE = new RegExp(`^\\|(?:(${COLOR_REGEXP})\\|)?([^|]+)\\|([^|]+)?$`);

/** `CommandSwimlane`. @see net/sourceforge/plantuml/activitydiagram3/command/CommandSwimlane.java:64-102 */
export function trySwimlane(ctx: ParseContext, idx: number, line: string): DispatchResult | ParseRefusal | null {
  const m = RE_SWIMLANE.exec(line);
  return m === null ? null : swimlane(ctx, idx, { name: m[2]!, color: m[1], label: m[3] });
}

/** `[%s]`, as the inside of a character class: Java's `\s`, which is ASCII only, and U+00A0. JavaScript's `\s` also
 *  takes U+2003, U+3000 and the like, which the jar reads as text. @see net/sourceforge/plantuml/regex/Pattern2.java:56 */
const BLANKS = String.raw`\t\n\x0B\f\r \u00A0`;
const RE_BLANK = new RegExp(`[${BLANKS}]`);
const isBlank = (text: string, at: number): boolean => RE_BLANK.test(text.charAt(at));

/** `text` without the blanks it starts with. */
function skipBlanks(text: string): string {
  let start = 0;
  while (isBlank(text, start)) start++;
  return text.slice(start);
}

/** `text` without the blanks it ends with. A `[blank]+$` pattern would be quadratic on a run inside the text. */
function dropTrailingBlanks(text: string): string {
  let end = text.length;
  while (isBlank(text, end - 1)) end--;
  return text.slice(0, end);
}

/** Upstream compiles every command without regard to case (`Pattern2.java:121`). */
const KEYWORD_HEAD = `^swimlane[${BLANKS}]`;
const RE_KEYWORD_HEAD = new RegExp(KEYWORD_HEAD, 'i');
/** `swimlane`, then one blank or more. The line is trimmed (`SingleLineCommand2.java:71-76`), so the rest starts and
 *  ends with a character that is no blank. */
const RE_HEAD = new RegExp(`${KEYWORD_HEAD}+([^${BLANKS}][^]*)$`, 'i');
const RE_COLOR_HEAD = new RegExp(`^${COLOR_REGEXP}`);
const RE_AS = new RegExp(`[${BLANKS}]as[${BLANKS}]`, 'i');
/** The shortest text `COLOR_REGEXP` takes: `#` and two word characters. */
const COLOR_MIN_LENGTH = 3;

/**
 * `ColorParser.exp7()`, `spaceZeroOrMore` and the start of `SWIMLANE`: `[colour, rest]`. The name needs at least one
 * character, so a colour that reaches the end of the line gives its last one up, as the pattern's backtracking does:
 * `#FFF0` is colour `#FFF` and name `0`. A separator cannot end a colour, so `#red-b` is `#red` and `-b`. What is left
 * of `#ab` is no colour, so all of it is the name.
 * @see net/sourceforge/plantuml/klimt/color/ColorParser.java:104-106
 */
function splitColor(rest: string): readonly [string | undefined, string] {
  const color = RE_COLOR_HEAD.exec(rest)?.[0];
  if (color === undefined) return [undefined, rest];
  const tail = skipBlanks(rest.slice(color.length));
  if (tail !== '') return [color, tail];
  const end = color.length - (/\w/.test(color.charAt(color.length - 2)) ? 1 : 2);
  return end < COLOR_MIN_LENGTH ? [undefined, rest] : [color.slice(0, end), color.slice(end)];
}

/**
 * `CommandSwimlane2`'s pattern, `^swimlane[%s]+(?:(COLOR))?[%s]*([^|]+?)(?:[%s]+as[%s]+([^|]+))?$`, in three linear
 * steps: the head, the colour, the first ` as `. The literal pattern is not used because its adjacent `[%s]+`, `[%s]*`,
 * `[^|]+?` and `[%s]+as` backtrack polynomially: a line of 10,000 spaces hangs it, and this runs in browsers. The unit
 * test holds the two to the same captures.
 * @see net/sourceforge/plantuml/activitydiagram3/command/CommandSwimlane2.java:65-80
 */
export function matchSwimlane2(line: string): SwimlaneArgs | undefined {
  const rest = RE_HEAD.exec(line)?.[1];
  if (rest === undefined) return undefined;
  const [color, body] = splitColor(rest);
  if (body.includes('|')) return undefined;
  const at = body.search(RE_AS);
  if (at === -1) return { name: body, color, label: undefined };
  return {
    name: dropTrailingBlanks(body.slice(0, at)),
    color,
    label: skipBlanks(body.slice(at + ' as '.length)),
  };
}

/** `swimlane [#colour] NAME [as LABEL]`, `CommandSwimlane2`.
 *  @see net/sourceforge/plantuml/activitydiagram3/command/CommandSwimlane2.java:102-109 */
export function trySwimlane2(ctx: ParseContext, idx: number, line: string): DispatchResult | ParseRefusal | null {
  const args = matchSwimlane2(line);
  return args === undefined ? null : swimlane(ctx, idx, args);
}

/** Whether `line` is in a lane command's reach. Neither pattern has the `;?` leaf of the bare keywords, so `parseNodes`
 *  must not strip its `;`: `|L2|lab;` is titled `lab;`, and `swimlane L1;` names a lane `L1;`. Wider than the two
 *  patterns on purpose: no other command starts this way, so a line they refuse (`|a|b|c|;`) is refused whole. */
export function isSwimlaneLine(line: string): boolean {
  return line.startsWith('|') || RE_KEYWORD_HEAD.test(line);
}
