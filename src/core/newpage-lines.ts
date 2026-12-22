/**
 * The `newpage` lines of a block that upstream runs as `CommandNewpage`. A multi-line command (a note, a legend, a class
 * body, a `[ ... ]` description, a `{{ }}` embed) consumes its body before any other command sees it
 * (`CommandMultilines2#isValid`, java:81-112), so a `newpage` line inside one is text. The style dispatch and the theme are scoped
 * to a page before its commands run, so the lines are found here, by the openers and closers alone.
 */
import { matchAnnotationCommand } from './annotations/commands.js';
import { createAnnotations } from './annotations/model.js';
import {
  ELEMENT_MULTILINE_END0_RE,
  ELEMENT_MULTILINE_END1_RE,
  ELEMENT_MULTILINE_OPEN_RE,
  ELEMENT_MULTILINE_OPEN_TYPE0_RE,
} from './element-open-pattern.js';
import { embeddedCloserOf, embeddedOpenerOf } from './preprocessor-collector.js';

/** @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandNewpage.java:66-69 */
const NEWPAGE_LINE = /^newpage$/i;

const NOTE_LINE = /^note\s/i;
/** The parts of a note's opener that may hold a `:` of their own: a url, a `::` in a name, a colour. */
const NOTE_COLON_HOLDERS = /\[\[.*?\]\]|::|#\S+/g;
/** `note "text" as N`, the named note on one line. @see CommandFactoryNote.java:95-111 */
const NOTE_NAMED_LINE = /^note\s+["\u201c\u201d]/i;
/** @see CommandFactoryNote.java:140-141, CommandFactoryNoteOnEntity.java:212-213, CommandFactoryNoteOnLink.java:100 */
const NOTE_END = /^end\s?note$/i;

/** The bodies in braces: `CommandCreateClassMultilines.java:95-97` (its `TYPE`), `CommandCreateEntityObjectMultilines`,
 *  `CommandCreateMap`, `CommandCreateJson`. A package's braces are two commands, so its content is not a body. */
const BRACE_BODY_LINE =
  /^[-#+~]?\s*(?:interface|enum|annotation|abstract|static|class|entity|protocol|struct|exception|metaclass|stereotype|dataclass|record|object|map|json)\s/i;
const BRACE_OPEN_END = /\{$/;
const BRACE_OPEN = /^\{$/;
/** @see CommandCreateClassMultilines.java:82, CommandFactoryNoteOnEntity.java:215-216 */
const BRACE_CLOSE = /^\}$/;

/** A block's lines with what the scan has learnt of them, so an opener nothing closes costs one look to the end. */
interface Scan {
  readonly lines: readonly string[];
  /** The closers with no line left: the scan only moves forward, so they stay so. */
  readonly spent: Set<RegExp>;
  /** The line that closes each embed. */
  readonly embeds: ReadonlyMap<number, number>;
}

/** The index of the first line from `from` that `end` closes, `undefined` without one: the opener is then no command. */
function closerFrom({ lines, spent }: Scan, from: number, end: RegExp): number | undefined {
  if (spent.has(end)) return undefined;
  for (let i = from; i < lines.length; i++) if (end.test(lines[i]!.trim())) return i;
  spent.add(end);
  return undefined;
}

/** Each embed's closer, by its opener: the pairs `EmbeddedDiagram#createAndSkip`'s `nested` count makes (java:97-114). */
function embedClosers(lines: readonly string[]): ReadonlyMap<number, number> {
  const closers = new Map<number, number>();
  const open: number[] = [];
  lines.forEach((line, i) => {
    if (embeddedCloserOf(line)) {
      const opener = open.pop();
      if (opener !== undefined) closers.set(opener, i);
    } else if (embeddedOpenerOf(line) !== null) open.push(i);
  });
  return closers;
}

function noteCloser(scan: Scan, at: number, line: string): number | undefined {
  if (!NOTE_LINE.test(line) || NOTE_NAMED_LINE.test(line)) return undefined;
  if (line.replace(NOTE_COLON_HOLDERS, '').includes(':')) return undefined; // the one-line form
  return closerFrom(scan, at + 1, BRACE_OPEN_END.test(line) ? BRACE_CLOSE : NOTE_END);
}

function elementCloser(scan: Scan, at: number, line: string): number | undefined {
  if (ELEMENT_MULTILINE_OPEN_TYPE0_RE.test(line)) return closerFrom(scan, at + 1, ELEMENT_MULTILINE_END0_RE);
  if (ELEMENT_MULTILINE_OPEN_RE.test(line)) return closerFrom(scan, at + 1, ELEMENT_MULTILINE_END1_RE);
  return undefined;
}

function braceBodyCloser(scan: Scan, at: number, line: string): number | undefined {
  if (!BRACE_BODY_LINE.test(line)) return undefined;
  if (BRACE_OPEN_END.test(line)) return closerFrom(scan, at + 1, BRACE_CLOSE);
  // The brace may stand alone on the next line (`CommandMultilines2#syntaxWithFinalBracket`, java:69-71).
  return BRACE_OPEN.test(scan.lines[at + 1]?.trim() ?? '') ? closerFrom(scan, at + 2, BRACE_CLOSE) : undefined;
}

/** The last line of the multi-line command `lines[at]` opens; `at` itself for any other line. */
function lastLineOfCommand(scan: Scan, at: number): number {
  const { lines, embeds } = scan;
  if (embeddedOpenerOf(lines[at]!) !== null) return embeds.get(at) ?? at;
  const line = lines[at]!.trim();
  const closer = noteCloser(scan, at, line) ?? braceBodyCloser(scan, at, line) ?? elementCloser(scan, at, line);
  if (closer !== undefined) return closer;
  const chrome = matchAnnotationCommand(lines, at, createAnnotations());
  return chrome === null ? at : at + chrome.consumed - 1;
}

/** One answer per block's lines: every page of a block asks, and the scan reads the whole block. */
const found = new WeakMap<readonly string[], readonly number[]>();

/** The indexes of the `newpage` command lines, in order. */
export function newpageLines(lines: readonly string[]): readonly number[] {
  const known = found.get(lines);
  if (known !== undefined) return known;
  const result: number[] = [];
  // Most blocks have none: the openers are only looked for when a line could be one.
  if (lines.some((line) => NEWPAGE_LINE.test(line.trim()))) {
    const scan: Scan = { lines, spent: new Set(), embeds: embedClosers(lines) };
    for (let i = 0; i < lines.length; i = lastLineOfCommand(scan, i) + 1)
      if (NEWPAGE_LINE.test(lines[i]!.trim())) result.push(i);
  }
  found.set(lines, result);
  return result;
}
