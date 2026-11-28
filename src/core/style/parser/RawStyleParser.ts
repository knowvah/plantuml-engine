/**
 * RawStyleParser — turns the raw text of a .skin file or `<style>` block into
 * a {@link RawStyleSheet}: a literal tree of `selector { ... }` blocks, with
 * no merging (RawStyleParser.java:51-71). Grammar, ignoring whitespace and
 * comments between tokens:
 *
 * ```
 *   sheet        ::= statement*
 *   statement    ::= rule | atMediaRule | variableDecl | propertyDecl
 *   rule         ::= ':'? selectorList '*'? '{' statement* '}'
 *   atMediaRule  ::= '@' anyCharExceptBraceOrSemicolon* '{' statement* '}'
 *   selectorList ::= name (',' name)*
 *   variableDecl ::= '--' name ':'? value (';' | end-of-line)
 *   propertyDecl ::= name ':'? value (';' | end-of-line)
 * ```
 *
 * Every error carries the 0-based line where the faulty statement starts
 * (96380842043). The lexical helpers live in {@link RawStyleCursor} (D3).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java
 */
import { getFromName, type PName } from '../PName.js';
import { parseDouble } from '../../java-number-format.js';
import type { BlocLines } from '../../utils/BlocLines.js';
import { NUL, RawStyleCursor, VAR_REF } from './raw-style-cursor.js';
import { RawSelector } from './RawSelector.js';
import { RawStyleRule } from './RawStyleRule.js';
import { RawStyleSheet } from './RawStyleSheet.js';
import { StyleParsingException } from './StyleParsingException.js';

/**
 * The properties the drawing code reads as a number; FontSize is not one
 * (its reader has a documented fallback).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:240-257
 */
const NUMERIC: ReadonlySet<PName> = new Set<PName>([
  'Shadowing',
  'LineThickness',
  'RoundCorner',
  'DiagonalCorner',
  'MinimumWidth',
  'BarWidth',
  'MarkerSize',
]);

/** "Shadowing true" has always been accepted by skinparam. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:266-269 */
const SHADOWING_WORDS: ReadonlySet<string> = new Set(['true', 'false', 'yes', 'no']);

/** Only digits and dots, as `ValueImpl#asDouble` reads them. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:271-276 */
function digitsAndDots(value: string): string {
  let digits = '';
  for (const c of value) if ((c >= '0' && c <= '9') || c === '.') digits += c;
  return digits;
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:72 */
export class RawStyleParser {
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:78 */
  private readonly variables = new Map<string, string>();
  /** `ArrayDeque` used as a stack: `push`/`pop`/`peek` at the end here. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:79 */
  private readonly stack: RawStyleRule[] = [];
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:80 */
  private readonly topLevel: RawStyleRule[] = [];
  /** Line where the statement being parsed starts. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:83-85 */
  private statementLine = 0;

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:87-89 */
  private constructor(private readonly ins: RawStyleCursor) {}

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:97-102 */
  static parse(lines: BlocLines): RawStyleSheet {
    if (lines.size() === 0) return new RawStyleSheet(new Map(), []);

    return new RawStyleParser(new RawStyleCursor(lines.inspectorWithNewlines())).run();
  }

  /**
   * Reaching end-of-file with blocks still open closes them, as if the
   * missing `}` had been there.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:104-136
   */
  private run(): RawStyleSheet {
    for (;;) {
      this.ins.skipWhitespaceAndComments();
      const c = this.ins.peek(0);
      if (c === NUL) break;

      this.statementLine = this.ins.lineIndex;
      this.parseStatement(c);
    }

    while (this.stack.length > 0) this.closeCurrentRule();

    return new RawStyleSheet(this.variables, this.topLevel);
  }

  /** `run`'s dispatch on the first character. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:111-122 */
  private parseStatement(c: string): void {
    if (c === '}') {
      this.ins.jump();
      this.closeCurrentRule();
    } else if (c === '@') {
      this.parseAtRule();
    } else if (c === ':') {
      // A selector may be written with a leading colon, e.g. ":foo {".
      this.ins.jump();
      this.parseSelectorHead(this.ins.readIdentifier());
    } else {
      this.parseStatementStartingWithIdentifier();
    }
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:142-159 */
  private parseStatementStartingWithIdentifier(): void {
    const head = this.ins.readIdentifier();
    if (head.length === 0)
      throw new StyleParsingException(`Unexpected character '${this.ins.peek(0)}'`, this.statementLine);

    if (head.startsWith('--')) {
      this.parseVariableDeclaration(head);
      return;
    }

    this.ins.skipWhitespaceAndComments();
    const next = this.ins.peek(0);
    if (next === ',' || next === '*' || next === '{') this.parseSelectorHead(head);
    else this.parsePropertyDeclaration(head);
  }

  /** `names` prints as a Java `List`: `[a, b]`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:161-189 */
  private parseSelectorHead(firstName: string): void {
    const names = [firstName];

    this.ins.skipWhitespaceAndComments();
    while (this.ins.peek(0) === ',') {
      this.ins.jump();
      this.ins.skipWhitespaceAndComments();
      names.push(this.ins.readIdentifier());
      this.ins.skipWhitespaceAndComments();
    }

    const star = this.ins.peek(0) === '*';
    if (star) {
      this.ins.jump();
      this.ins.skipWhitespaceAndComments();
    }

    if (this.ins.peek(0) !== '{')
      throw new StyleParsingException(`Expected '{' after selector [${names.join(', ')}]`, this.statementLine);
    this.ins.jump();

    this.stack.push(
      RawStyleRule.forSelectors(
        names.map((name) => RawSelector.classify(name)),
        star,
      ),
    );
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:191-205 */
  private parseAtRule(): void {
    this.ins.jump(); // consume '@'
    let header = '';
    for (;;) {
      const c = this.ins.peek(0);
      if (c === NUL || c === '}' || c === ';')
        throw new StyleParsingException(`Unterminated @ rule: '@${header}'`, this.statementLine);
      if (c === '{') break;
      header += c;
      this.ins.jump();
    }
    this.ins.jump(); // consume '{'
    this.stack.push(RawStyleRule.forMedia(header.trim()));
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:207-210 */
  private parseVariableDeclaration(name: string): void {
    const value = this.ins.readValue();
    this.variables.set(name.substring(2), this.resolveVariables(value));
  }

  /** An unknown property name is silently ignored. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:212-225 */
  private parsePropertyDeclaration(name: string): void {
    const current = this.stack.at(-1);
    if (current === undefined)
      throw new StyleParsingException(`Property '${name}' declared outside of any block`, this.statementLine);

    const rawValue = this.ins.readValue();
    const pname = getFromName(name, 'REGULAR');
    if (pname === undefined) return;

    const value = this.resolveVariables(rawValue);
    this.checkNumericValue(pname, value);
    current.putProperty(pname, value);
  }

  /**
   * A numeric property whose value has no number in it is rejected here with
   * the declaration's line, instead of becoming NaN far from its cause.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:259-283
   */
  private checkNumericValue(pname: PName, value: string): void {
    if (!NUMERIC.has(pname)) return;

    if (value.length === 0) throw new StyleParsingException(`Missing value for ${pname}`, this.statementLine);

    if (pname === 'Shadowing' && SHADOWING_WORDS.has(value.toLowerCase())) return;

    if (parseDouble(digitsAndDots(value)) === undefined)
      throw new StyleParsingException(
        `Invalid value '${value}' for ${pname}: a number is expected`,
        this.statementLine,
      );
  }

  /**
   * A stray `}` with nothing open is silently ignored, like the legacy
   * tokenizer's guarded `Context#pop`.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:285-302
   */
  private closeCurrentRule(): void {
    const closed = this.stack.pop();
    if (closed === undefined) return;

    const parent = this.stack.at(-1);
    if (parent === undefined) this.topLevel.push(closed);
    else parent.addChild(closed);
  }

  /** Every `var(--name)` replaced by the value learnt for `name`; unknown ones stay. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleParser.java:451-466 */
  private resolveVariables(value: string): string {
    if (!value.includes('var(')) return value;

    return value.replace(VAR_REF, (whole, varName: string) => this.variables.get(varName) ?? whole);
  }
}
