/**
 * `ReadFilterAddConfig` -- the lines a caller configures (upstream's `--theme` and `-config`,
 * `CliOptions.java:117-121`), inserted right after every `@start` line, at that line's location, so the lines after
 * them keep their numbers.
 *
 * Upstream decorates a pull reader; this port has the whole document as an array (`ReadLineReader.ts`), so this is a
 * function over one.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/preproc2/ReadFilterAddConfig.java:55-82
 */
import { nextUncommentedLine } from './ReadFilterQuoteComment.js';
import { isStartDirective } from './StartUtils.js';
import { StringLocated } from './StringLocated.js';

/**
 * `new ReadFilterQuoteComment().applyFilter(new ReadLineList(config, location))`.
 * @see ReadFilterAddConfig.java:75-76
 */
function insertedLines(config: readonly string[], start: StringLocated): StringLocated[] {
  const lines = config.map((text) => new StringLocated(text, start.getLocation()));
  const out: StringLocated[] = [];
  for (let next = nextUncommentedLine(lines, 0); next !== undefined; next = nextUncommentedLine(lines, next.index))
    out.push(next.line);
  return out;
}

// Code review: config lines are copied after every @start line, so memory grows as (@start lines) x (theme lines), as
// ReadFilterAddConfig does. Revisit if untrusted sources need a size bound.
/** `lines` with `config` after each `@start` line. @see ReadFilterAddConfig.java:71-78 */
export function addConfigLines(lines: readonly StringLocated[], config: readonly string[]): readonly StringLocated[] {
  if (config.length === 0) return lines;
  return lines.flatMap((line) =>
    isStartDirective(line.getString()) ? [line, ...insertedLines(config, line)] : [line],
  );
}
