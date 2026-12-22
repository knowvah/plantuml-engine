/**
 * `ReadFilterQuoteComment`: a reader that drops comment lines and `/' ... '/` blocks, and cuts an inner comment out of
 * the line that holds it. Upstream decorates a pull reader; the port's documents are arrays (`ReadLineReader.ts`), so
 * this is one step of it, which `ReadFilterMergeLines.ts` and `ReadFilterAddConfig.ts` drive.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/preproc2/ReadFilterQuoteComment.java
 */
import type { StringLocated } from './StringLocated.js';

/**
 * The first line at or after `from` that is not a comment, and the index after it.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/preproc2/ReadFilterQuoteComment.java:52-85
 */
export function nextUncommentedLine(
  lines: readonly StringLocated[],
  from: number,
): { line: StringLocated; index: number } | undefined {
  let longComment = false;
  for (let i = from; i < lines.length; i++) {
    const trim = lines[i]!.getString().replace(/\t/gu, ' ').trim();
    if (longComment) {
      if (trim.endsWith("'/")) longComment = false;
      continue;
    }
    if (trim.startsWith("'")) continue;
    if (trim.startsWith("/'")) {
      if (trim.endsWith("'/")) continue;
      if (!trim.includes("'/")) {
        longComment = true;
        continue;
      }
    }
    return { line: lines[i]!.removeInnerComment(), index: i + 1 };
  }
  return undefined;
}
