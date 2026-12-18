import { LineLocationImpl } from '../../src/core/tim/LineLocationImpl.js';
import { StringLocated } from '../../src/core/tim/StringLocated.js';

/** `texts` as a reader locates them: line `i` at position `i` of `description`. */
export function locatedLines(texts: readonly string[], description = 'string'): StringLocated[] {
  let location = new LineLocationImpl(description, undefined);
  return texts.map((text) => {
    location = location.oneLineRead();
    return new StringLocated(text, location);
  });
}

/** The text of each located line. */
export function textsOf(lines: readonly StringLocated[]): string[] {
  return lines.map((line) => line.getString());
}

/** Each line's own position, as its location reports it. */
export function positionsOf(lines: readonly StringLocated[]): (number | undefined)[] {
  return lines.map((line) => line.getLocation()?.getPosition());
}
