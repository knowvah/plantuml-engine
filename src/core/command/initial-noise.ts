/**
 * `UmlSource#removeInitialNoise`, which `PSystemBasicFactory`, `PSystemSingleLineFactory` and `PSystemNgDotFactory`
 * start with (`source = source.removeInitialNoise()`): the source they walk, count and hand to their errors.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/UmlSource.java:78-104
 */
import { getKeywordArgument } from '../string-utils-trim.js';

/** The keywords of a noise line, each followed by an argument. */
const NOISE_KEYWORDS = ['skinparam', 'skinparamlocked', '!pragma'];

/**
 * `UmlSource#isNoise`: the keyword in any case, the line indented or not.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/UmlSource.java:97-104
 */
function isNoise(line: string): boolean {
  return line === '' || NOISE_KEYWORDS.some((keyword) => getKeywordArgument(line, keyword) !== undefined);
}

/** One line of upstream's `UmlSource`, with its index into that source. */
export interface Located {
  readonly text: string;
  readonly k: number;
}

/**
 * Keep the `@start` line, drop every noise line directly after it.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/UmlSource.java:78-92
 */
export function removeInitialNoise(all: readonly string[]): Located[] {
  let cut = 1;
  while (cut < all.length && isNoise(all[cut]!)) cut++;
  const located = all.map((text, k) => ({ text, k }));
  return [...located.slice(0, 1), ...located.slice(cut)];
}
