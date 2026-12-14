/**
 * A theme, and an included text, without the YAML header that may open it.
 *
 * Upstream is a `ReadLine` decorator. This port has the whole text as lines, so it is one pass over them.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/preproc/ReadLineWithYamlHeader.java
 */
import type { StringLocated } from './StringLocated.js';

/** `ReadLineWithYamlHeader.java#isSeparator`. */
const YAML_SEPARATOR = '---';

export interface WithYamlHeader {
  /** The lines after the header. */
  readonly lines: readonly StringLocated[];
  /** `getMetadata`, in the order of the header, as upstream's `LinkedHashMap`. */
  readonly metadata: Readonly<Record<string, string>>;
}

/**
 * `ReadLineWithYamlHeader#readLine`: when the FIRST line is exactly `---`,
 * every line up to the next `---` is header -- each `key: value` (colon past
 * index 0) recorded, trimmed -- and both separators are dropped.
 */
export function readWithYamlHeader(lines: readonly StringLocated[]): WithYamlHeader {
  const metadata: Record<string, string> = {};
  if (lines[0]?.getString() !== YAML_SEPARATOR) return { lines, metadata };

  let i = 1;
  for (; i < lines.length && lines[i]!.getString() !== YAML_SEPARATOR; i++) {
    const tmp = lines[i]!.getString();
    const idx = tmp.indexOf(':');
    if (idx > 0) metadata[tmp.substring(0, idx).trim()] = tmp.substring(idx + 1).trim();
  }
  return { lines: lines.slice(i + 1), metadata };
}
