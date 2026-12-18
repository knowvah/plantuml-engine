import type { StringLocated } from '../tim/StringLocated.js';

/** What `parseJsonString` (`CommandCreateJson.ts`) reads as one escape of two characters. */
const SHORT_ESCAPES = '"\\/bfnrt';
const SHORT_ESCAPE_LENGTH = 2;
/** A backslash, `u` and four hex digits. */
const UNICODE_ESCAPE_LENGTH = 6;

/** How far the parser moves at the backslash at `i`, or `undefined` when the next line holds the rest of the escape. */
function escapeLength(text: string, i: number): number | undefined {
  const next = text.charAt(i + 1);
  const length = next === 'u' ? UNICODE_ESCAPE_LENGTH : SHORT_ESCAPES.includes(next) ? SHORT_ESCAPE_LENGTH : 1;
  return next === '' || i + length > text.length ? undefined : length;
}

/**
 * PORT-ONLY: the bracket depth of a json body read line by line. `CommandCreateJson#finalVerification` parses the whole
 * body again at every `}` line, which takes N^2 steps on a body of N such lines; a body whose brackets do not balance
 * outside its strings cannot parse, with or without the outer braces, so those lines need no parse.
 */
export class JsonBodyBrackets {
  private depth = 0;
  private everNegative = false;
  private inString = false;
  /** An escape the last line cut short: the lines are joined with nothing between them. */
  private cut = '';

  /** Reads the next line of the body. */
  add(line: StringLocated): void {
    const text = this.cut + line.getString();
    this.cut = '';
    let i = 0;
    while (i < text.length) {
      const c = text.charAt(i);
      if (this.inString && c === '\\') {
        const length = escapeLength(text, i);
        if (length === undefined) {
          this.cut = text.slice(i);
          return;
        }
        i += length;
        continue;
      }
      if (c === '"') this.inString = !this.inString;
      else if (!this.inString) this.bracket(c);
      i++;
    }
  }

  private bracket(c: string): void {
    if (c === '{' || c === '[') this.depth++;
    else if (c === '}' || c === ']') this.depth--;
    if (this.depth < 0) this.everNegative = true;
  }

  /** Whether the body read so far can be json. */
  canParse(): boolean {
    return this.depth === 0 && !this.everNegative && !this.inString;
  }
}
