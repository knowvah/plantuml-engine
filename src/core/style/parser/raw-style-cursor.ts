/**
 * The lexical half of {@link RawStyleParser}: its character cursor, the line
 * counter of 96380842043, and the private helpers that only read characters
 * (`readValue`, `readIdentifier`, `readQuoted`, `isDelimiter`,
 * `skipInlineSpaces`, `skipWhitespaceAndComments`, `skipUntil`,
 * `skipUntilSequence`). Split out of `RawStyleParser.ts` for the
 * complexity hook (decisions D3); every method keeps its upstream name.
 *
 * Mutable cursor: `lineIndex` and the inspector advance in place on
 * {@link RawStyleCursor.jump}, as upstream's fields do.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java
 */
import type { CharInspector } from '../../utils/CharInspector.js';

/** Java's `'\0'`, the inspector's end sentinel. */
export const NUL = '\0';

/** Java's `\s` (no UNICODE_CHARACTER_CLASS). */
const SPACE = '[ \\t\\n\\x0B\\f\\r]';

/** `var(--name)`, `var(-name)` or `var(name)`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:74-75 */
export const VAR_REF = new RegExp(`var\\(${SPACE}*-*([A-Za-z_][-\\w]*)${SPACE}*\\)`, 'g');

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:397-407 */
function isDelimiter(c: string): boolean {
  return c === NUL || ' \t\n\r{};,:*'.includes(c);
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:72 */
export class RawStyleCursor {
  /** 0-based index of the line being read. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:81-82 */
  lineIndex = 0;

  constructor(private readonly ins: CharInspector) {}

  peek(ahead: number): string {
    return this.ins.peek(ahead);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:91-95 */
  jump(): void {
    if (this.ins.peek(0) === '\n') this.lineIndex++;
    this.ins.jump();
  }

  /**
   * Up to (not including) the next `;`, end-of-line or `}`; a double-quoted
   * segment is copied verbatim without its quotes.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:304-344
   */
  readValue(): string {
    this.skipInlineSpaces();
    while (this.peek(0) === ':') this.jump();
    this.skipInlineSpaces();

    let sb = '';
    for (;;) {
      const c = this.peek(0);
      if (c === NUL || c === '\n' || c === '\r' || c === '}') break;
      if (c === ';') {
        this.jump();
        break;
      }
      if (c === '"') {
        sb += this.readQuoted();
        continue;
      }
      sb += c;
      this.jump();
    }
    return sb.trim();
  }

  /**
   * One bare identifier, or a double-quoted string; a dot-led (stereotype)
   * name may carry embedded spaces and is trimmed.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:346-382
   */
  readIdentifier(): string {
    if (this.peek(0) === '"') return this.readQuoted();

    const stereotypeLed = this.peek(0) === '.';
    let sb = '';
    for (;;) {
      const c = this.peek(0);
      if (!(c === ' ' && stereotypeLed) && isDelimiter(c)) break;
      sb += c;
      this.jump();
    }
    return stereotypeLed ? sb.trim() : sb;
  }

  /** Also `readValue`'s inline quoted segment (java:330-337), the same loop. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:384-395 */
  readQuoted(): string {
    this.jump(); // opening quote
    let sb = '';
    while (this.peek(0) !== NUL && this.peek(0) !== '"') {
      sb += this.peek(0);
      this.jump();
    }
    if (this.peek(0) === '"') this.jump();
    return sb;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:409-412 */
  skipInlineSpaces(): void {
    while (this.peek(0) === ' ' || this.peek(0) === '\t') this.jump();
  }

  /** Whitespace and `//`, `/* *\/`, `/' '/` comments. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:414-433 */
  skipWhitespaceAndComments(): void {
    for (;;) {
      const c = this.peek(0);
      if (c === ' ' || c === '\t' || c === '\n' || c === '\r') this.jump();
      else if (c !== '/') return;
      else if (this.peek(1) === '/') this.skipUntil('\n');
      else if (this.peek(1) === '*' || this.peek(1) === "'") this.skipComment(this.peek(1));
      else return;
    }
  }

  /** Jumps `/` + `first`, then up to and past `first` + `/`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:422-429 */
  private skipComment(first: string): void {
    this.jump();
    this.jump();
    this.skipUntilSequence(first, '/');
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:435-438 */
  private skipUntil(end: string): void {
    while (this.peek(0) !== NUL && this.peek(0) !== end) this.jump();
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:440-449 */
  private skipUntilSequence(first: string, second: string): void {
    while (this.peek(0) !== NUL) {
      if (this.peek(0) === first && this.peek(1) === second) {
        this.jump();
        this.jump();
        return;
      }
      this.jump();
    }
  }
}
