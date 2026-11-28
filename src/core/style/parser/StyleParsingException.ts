/**
 * StyleParsingException — a style text {@link RawStyleParser} rejects, as of
 * 96380842043: it carries the 0-based line, in the text given to the parser,
 * where the faulty statement starts (-1 when unknown), so the command can
 * report the error on its own line.
 *
 * Coexists with the old engine's same-named class in `parser/StyleParser.ts`
 * until T13 removes that one.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/StyleParsingException.java
 */

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/StyleParsingException.java:38 */
export class StyleParsingException extends Error {
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/StyleParsingException.java:40 */
  private readonly line: number;

  /** `(msg)` = `(msg, -1)`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/StyleParsingException.java:42-53 */
  constructor(msg: string, line = -1) {
    super(msg);
    this.name = 'StyleParsingException';
    this.line = line;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/StyleParsingException.java:55-57 */
  getLine(): number {
    return this.line;
  }
}
