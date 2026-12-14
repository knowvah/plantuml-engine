/**
 * Removes the comment prefix of a diagram that is kept inside the comments of another language: the text before
 * `@start` is dropped from every line that begins with it.
 *
 * Upstream is a `ReadLine` decorator. This port has the whole text as lines, so it is one pass over them. Its
 * `setPaused` is not ported: only `BlockUmlBuilder` pauses a reader, and no included file is read by that class.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/preproc/UncommentReadLine.java
 */
import { beforeStartUml } from './StartUtils.js';
import { StringLocated } from './StringLocated.js';

export function uncommentLines(lines: readonly StringLocated[]): StringLocated[] {
  let headerToRemove: string | undefined;
  return lines.map((line) => {
    const text = line.getString();
    headerToRemove = beforeStartUml(text) ?? headerToRemove;
    if (headerToRemove === undefined) return line;
    if (headerToRemove.startsWith(text)) return new StringLocated('', line.getLocation());
    return text.startsWith(headerToRemove) ? line.substring(headerToRemove.length) : line;
  });
}
