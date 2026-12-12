/**
 * The lexer of the Python subset: source text to tokens, with INDENT, DEDENT and NEWLINE as CPython makes them.
 *
 * @see sanskrit/PyLexer.java:14-334 at b066ee08c
 */
import { KEYWORDS, OPS1, OPS2, OPS3, isDecimalDigit, isLetter, javaDigit, parseLong } from './PyLexer-chars.js';
import { PyFloat } from './PyFloat.js';
import { PySyntaxError } from './PySyntaxError.js';
import { StringLit, Token, type TokenValue } from './Token.js';

/** The pairs `checkUnderscores` refuses beside an underscore (PyLexer.java:319-320). */
const MISPLACED_UNDERSCORE: readonly string[] = ['__', '_.', '._', '_e', '_E', 'e_', 'E_'];

/** The depth of nesting of indentation the lexer accepts: `new int[100]` (PyLexer.java:57). */
const INDENT_LEVELS = 100;
/** The messages thrown from more than one place (PyLexer.java:72,113; :229,239). */
const TABS_MESSAGE = 'tabs are not allowed; indent with spaces';
const UNTERMINATED_STRING = 'unterminated string literal';
/** The longest string prefix: `rf` / `fr` (PyLexer.java:205-211). */
const MAX_STRING_PREFIX_LENGTH = 2;

/** The outcome of one measure of indentation: what the loop of `run` does next (PyLexer.java:79-90). */
const enum LineStart {
  CONTINUE,
  BREAK,
  SCAN,
}

/**
 * Splits Python source into tokens, producing INDENT / DEDENT / NEWLINE the way
 * CPython does: no newline token inside brackets, blank and comment-only lines
 * ignored, backslash continuation. Tabs are rejected.
 *
 * `indents`, `depthIndent`, `paren` and `lineStartPending` are locals of Java's
 * `run()`; they are fields here so that `run` can be split at its statement
 * boundaries (D4). One `PyLexer` runs once.
 *
 * @see sanskrit/PyLexer.java:14-334 at b066ee08c
 */
export class PyLexer {
  static readonly KEYWORDS: ReadonlySet<string> = KEYWORDS;

  private readonly src: string;
  private pos = 0;
  private line = 1;
  private lineStart = 0;
  private readonly tokens: Token[] = [];
  /** Open indentation columns; index 0 is column 0 (PyLexer.java:57). */
  private readonly indents: number[] = new Array<number>(INDENT_LEVELS).fill(0);
  private depthIndent = 0;
  private paren = 0;
  private lineStartPending = true;

  /** @see sanskrit/PyLexer.java:32-34 at b066ee08c */
  private constructor(source: string) {
    this.src = source.replaceAll('\r\n', '\n').replaceAll('\r', '\n');
  }

  /**
   * Tokenizes a text that starts on the given line of the source, for the
   * tokens to carry the line of the source (`firstLine` defaults to 1: the
   * Java overload without it, PyLexer.java:36-38).
   *
   * @see sanskrit/PyLexer.java:36-45 at b066ee08c
   */
  static tokenize(source: string, firstLine = 1): Token[] {
    const lexer = new PyLexer(source);
    lexer.line = firstLine;
    return lexer.run();
  }

  /** @see sanskrit/PyLexer.java:47-49 at b066ee08c */
  private error(message: string): PySyntaxError {
    return new PySyntaxError(message, this.line, this.pos - this.lineStart);
  }

  /** @see sanskrit/PyLexer.java:51-53 at b066ee08c */
  private add(kind: number, text: string, startLine: number, startCol: number, value: TokenValue = undefined): void {
    this.tokens.push(new Token(kind, text, startLine, startCol, value));
  }

  /** @see sanskrit/PyLexer.java:55-162 at b066ee08c */
  private run(): Token[] {
    const n = this.src.length;
    while (true) {
      if (this.lineStartPending && this.paren === 0) {
        const next = this.run_lineStart(n);
        if (next === LineStart.CONTINUE) continue;
        if (next === LineStart.BREAK) break;
      }
      if (this.pos >= n) break;
      this.run_scan(n);
    }
    return this.run_end();
  }

  /**
   * Measures the indentation of the next logical line (PyLexer.java:63-90).
   * Mutates `pos`, `line`, `lineStart` as the Java does; the result is the
   * `continue`/`break`/fall-through of the loop body.
   *
   * @see sanskrit/PyLexer.java:62-106 at b066ee08c
   */
  private run_lineStart(n: number): LineStart {
    let col = 0;
    let p = this.pos;
    while (p < n && this.src.charAt(p) === ' ') {
      p++;
      col++;
    }
    if (p < n && (this.src.charAt(p) === '\t' || this.src.charAt(p) === '\f')) {
      this.pos = p;
      throw this.error(TABS_MESSAGE);
    }
    if (p >= n) {
      this.pos = p;
      return LineStart.BREAK;
    }
    if (this.run_blankLine(this.src.charAt(p), p, n)) return LineStart.CONTINUE;
    this.pos = p;
    this.run_indentLevel(col);
    this.lineStartPending = false;
    return LineStart.SCAN;
  }

  /**
   * A line with nothing on it, or only a comment, is skipped (the two
   * `continue`s of PyLexer.java:79-90); true if it was one.
   *
   * @see sanskrit/PyLexer.java:78-90 at b066ee08c
   */
  private run_blankLine(c: string, p: number, n: number): boolean {
    if (c === '\n') {
      this.pos = p + 1;
      this.line++;
      this.lineStart = this.pos;
      return true;
    }
    if (c === '#') {
      while (p < n && this.src.charAt(p) !== '\n') p++;
      this.pos = p;
      return true;
    }
    return false;
  }

  /** @see sanskrit/PyLexer.java:92-104 at b066ee08c */
  private run_indentLevel(col: number): void {
    if (col > this.indents[this.depthIndent]!) {
      if (this.depthIndent + 1 >= this.indents.length) throw this.error('too many levels of indentation');
      this.indents[++this.depthIndent] = col;
      this.add(Token.INDENT, '', this.line, 0);
    } else {
      while (col < this.indents[this.depthIndent]!) {
        this.depthIndent--;
        this.add(Token.DEDENT, '', this.line, 0);
      }
      if (col !== this.indents[this.depthIndent]) {
        throw this.error('unindent does not match any outer indentation level');
      }
    }
  }

  /**
   * One step of the scan of a line: the `if` chain of PyLexer.java:109-148,
   * cut after the backslash arm (the rest is `run_token`).
   */
  private run_scan(n: number): void {
    const c = this.src.charAt(this.pos);
    if (c === ' ') {
      this.pos++;
    } else if (c === '\t' || c === '\f') {
      throw this.error(TABS_MESSAGE);
    } else if (c === '#') {
      this.run_comment(n);
    } else if (c === '\n') {
      this.run_newline();
    } else if (c === '\\') {
      this.run_backslash(n);
    } else {
      this.run_token(c, n);
    }
  }

  /** @see sanskrit/PyLexer.java:114-116 at b066ee08c */
  private run_comment(n: number): void {
    while (this.pos < n && this.src.charAt(this.pos) !== '\n') this.pos++;
  }

  /** The arms of PyLexer.java:133-148 after the backslash. */
  private run_token(c: string, n: number): void {
    if (PyLexer.isDigit(c) || (c === '.' && this.pos + 1 < n && PyLexer.isDigit(this.src.charAt(this.pos + 1)))) {
      this.number();
    } else if (PyLexer.isIdentStart(c)) {
      this.nameOrString();
    } else if (c === '"' || c === "'") {
      this.string(this.pos, false, false);
    } else {
      this.run_bracket(c);
    }
  }

  /** @see sanskrit/PyLexer.java:117-124 at b066ee08c */
  private run_newline(): void {
    if (this.paren === 0) {
      this.add(Token.NEWLINE, '', this.line, this.pos - this.lineStart);
      this.lineStartPending = true;
    }
    this.pos++;
    this.line++;
    this.lineStart = this.pos;
  }

  /** @see sanskrit/PyLexer.java:125-132 at b066ee08c */
  private run_backslash(n: number): void {
    if (this.pos + 1 < n && this.src.charAt(this.pos + 1) === '\n') {
      this.pos += 2;
      this.line++;
      this.lineStart = this.pos;
    } else {
      throw this.error('unexpected character after line continuation character');
    }
  }

  /** @see sanskrit/PyLexer.java:139-147 at b066ee08c */
  private run_bracket(c: string): void {
    if ('([{'.includes(c)) this.paren++;
    else if (')]}'.includes(c)) {
      this.paren--;
      if (this.paren < 0) throw this.error(`unmatched '${c}'`);
    }
    this.operator();
  }

  /** @see sanskrit/PyLexer.java:150-161 at b066ee08c */
  private run_end(): Token[] {
    if (this.paren > 0) throw this.error('unexpected end of file: unclosed bracket');
    const last = this.tokens[this.tokens.length - 1];
    if (last !== undefined && last.kind !== Token.NEWLINE && last.kind !== Token.DEDENT && last.kind !== Token.INDENT) {
      this.add(Token.NEWLINE, '', this.line, this.pos - this.lineStart);
    }
    while (this.depthIndent > 0) {
      this.depthIndent--;
      this.add(Token.DEDENT, '', this.line, 0);
    }
    this.add(Token.END, '', this.line, 0);
    return this.tokens;
  }

  /** @see sanskrit/PyLexer.java:164-166 at b066ee08c */
  private static isDigit(c: string): boolean {
    return c >= '0' && c <= '9';
  }

  /** @see sanskrit/PyLexer.java:168-170 at b066ee08c */
  private static isIdentStart(c: string): boolean {
    return c === '_' || isLetter(c);
  }

  /** `Character.isLetterOrDigit`: a letter or a digit of category Nd. @see sanskrit/PyLexer.java:172-174 at b066ee08c */
  private static isIdentPart(c: string): boolean {
    return c === '_' || isLetter(c) || isDecimalDigit(c);
  }

  /** @see sanskrit/PyLexer.java:176-197 at b066ee08c */
  private operator(): void {
    const col = this.pos - this.lineStart;
    for (const op of OPS3) {
      if (this.src.startsWith(op, this.pos)) {
        this.add(Token.OP, op, this.line, col);
        this.pos += op.length;
        return;
      }
    }
    for (const op of OPS2) {
      if (this.src.startsWith(op, this.pos)) {
        this.add(Token.OP, op, this.line, col);
        this.pos += op.length;
        return;
      }
    }
    const c = this.src.charAt(this.pos);
    if (OPS1.includes(c)) {
      this.add(Token.OP, c, this.line, col);
      this.pos++;
      return;
    }
    throw this.error(`invalid character '${c}'`);
  }

  /** @see sanskrit/PyLexer.java:199-216 at b066ee08c */
  private nameOrString(): void {
    const start = this.pos;
    const col = this.pos - this.lineStart;
    while (this.pos < this.src.length && PyLexer.isIdentPart(this.src.charAt(this.pos))) this.pos++;
    const word = this.src.substring(start, this.pos);
    if (this.nameOrString_prefix(start, word)) return;
    if (KEYWORDS.has(word)) this.add(Token.KEYWORD, word, this.line, col);
    else this.add(Token.NAME, word, this.line, col);
  }

  /** A word of at most two letters followed by a quote may be a string prefix; true if it was (PyLexer.java:205-211). */
  private nameOrString_prefix(start: number, word: string): boolean {
    const q = this.src.charAt(this.pos);
    if (this.pos < this.src.length && (q === '"' || q === "'") && word.length <= MAX_STRING_PREFIX_LENGTH) {
      const p = word.toLowerCase();
      if (p === 'r' || p === 'f' || p === 'u' || p === 'rf' || p === 'fr') {
        this.string(start, p.includes('r'), p.includes('f'));
        return true;
      }
    }
    return false;
  }

  /**
   * Reads a string whose prefix starts at `start`; `pos` is on the opening quote.
   *
   * @see sanskrit/PyLexer.java:218-252 at b066ee08c
   */
  private string(start: number, raw: boolean, fstring: boolean): void {
    const startLine = this.line;
    const col = start - this.lineStart;
    const q = this.src.charAt(this.pos);
    const triple = this.src.startsWith(q + q + q, this.pos);
    this.pos += triple ? 3 : 1;
    const bodyStart = this.pos;
    while (!this.string_step(q, triple, startLine, col));
    const body = this.src.substring(bodyStart, this.pos);
    this.pos += triple ? 3 : 1;
    this.add(Token.STRING, this.src.substring(start, this.pos), startLine, col, new StringLit(body, raw, fstring));
  }

  /** One turn of the loop of PyLexer.java:227-248; true at the closing quote. */
  private string_step(q: string, triple: boolean, startLine: number, col: number): boolean {
    const n = this.src.length;
    if (this.pos >= n) throw new PySyntaxError(UNTERMINATED_STRING, startLine, col);
    const c = this.src.charAt(this.pos);
    if (c === '\\') {
      if (this.pos + 1 < n && this.src.charAt(this.pos + 1) === '\n') {
        this.line++;
        this.lineStart = this.pos + 2;
      }
      this.pos += 2;
    } else if (c === '\n') {
      if (!triple) throw new PySyntaxError(UNTERMINATED_STRING, startLine, col);
      this.pos++;
      this.line++;
      this.lineStart = this.pos;
    } else if (c === q && (!triple || this.src.startsWith(q + q + q, this.pos))) {
      return true;
    } else {
      this.pos++;
    }
    return false;
  }

  /** @see sanskrit/PyLexer.java:254-314 at b066ee08c */
  private number(): void {
    const start = this.pos;
    const col = this.pos - this.lineStart;
    const n = this.src.length;
    const c = this.src.charAt(this.pos);
    if (c === '0' && this.pos + 1 < n && 'xXoObB'.includes(this.src.charAt(this.pos + 1))) {
      this.number_radix(start, col, n);
      return;
    }
    const isFloat = this.number_float(n);
    const text = this.checkUnderscores(this.src.substring(start, this.pos));
    this.endOfNumber();
    if (isFloat) {
      // Java Double.parseDouble and Number() read "1.", ".5" and "1e5" alike.
      this.add(Token.NUMBER, this.src.substring(start, this.pos), this.line, col, new PyFloat(Number(text)));
    } else {
      this.number_decimal(text, start, col);
    }
  }

  /** The digits, fraction and exponent of a decimal number; true if it is a float (PyLexer.java:279-298). */
  private number_float(n: number): boolean {
    let isFloat = false;
    this.skipDigits(n);
    if (this.pos < n && this.src.charAt(this.pos) === '.') {
      isFloat = true;
      this.pos++;
      this.skipDigits(n);
    }
    if (this.pos < n && (this.src.charAt(this.pos) === 'e' || this.src.charAt(this.pos) === 'E')) {
      isFloat = this.number_exponent(n) || isFloat;
    }
    return isFloat;
  }

  /** The loop `while (pos < n && (isDigit(...) || ... == '_')) pos++` that PyLexer.java:280,285,295 spells out. */
  private skipDigits(n: number): void {
    while (this.pos < n && (PyLexer.isDigit(this.src.charAt(this.pos)) || this.src.charAt(this.pos) === '_'))
      this.pos++;
  }

  /** The exponent part of a number, if `e` starts one; true when it did (PyLexer.java:288-298). */
  private number_exponent(n: number): boolean {
    let p = this.pos + 1;
    if (p < n && (this.src.charAt(p) === '+' || this.src.charAt(p) === '-')) p++;
    if (p < n && PyLexer.isDigit(this.src.charAt(p))) {
      this.pos = p;
      this.skipDigits(n);
      return true;
    }
    return false;
  }

  /** @see sanskrit/PyLexer.java:303-313 at b066ee08c */
  private number_decimal(text: string, start: number, col: number): void {
    if (text.length > 1 && text.charAt(0) === '0' && !/^0+$/.test(text)) {
      throw this.error('leading zeros in decimal integer literals are not permitted');
    }
    const v = parseLong(text, 10);
    if (v === undefined) throw this.error('integer literal too large');
    this.add(Token.NUMBER, this.src.substring(start, this.pos), this.line, col, v);
  }

  /** @see sanskrit/PyLexer.java:259-278 at b066ee08c */
  private number_radix(start: number, col: number, n: number): void {
    const kind = this.src.charAt(this.pos + 1).toLowerCase();
    const radix = kind === 'x' ? 16 : kind === 'o' ? 8 : 2;
    this.pos += 2;
    const digitsStart = this.pos;
    while (this.pos < n && (javaDigit(this.src.charAt(this.pos), 16) >= 0 || this.src.charAt(this.pos) === '_'))
      this.pos++;
    const digits = this.checkUnderscores(this.src.substring(digitsStart, this.pos));
    if (digits.length === 0) throw this.error('invalid number literal');
    const v = parseLong(digits, radix);
    if (v === undefined) throw this.error('invalid or too large number literal');
    this.endOfNumber();
    this.add(Token.NUMBER, this.src.substring(start, this.pos), this.line, col, v);
  }

  /** @see sanskrit/PyLexer.java:316-323 at b066ee08c */
  private checkUnderscores(s: string): string {
    if (!s.includes('_')) return s;
    if (s.startsWith('_') || s.endsWith('_') || MISPLACED_UNDERSCORE.some((bad) => s.includes(bad))) {
      throw this.error('invalid decimal literal');
    }
    return s.replaceAll('_', '');
  }

  /** @see sanskrit/PyLexer.java:325-333 at b066ee08c */
  private endOfNumber(): void {
    if (this.pos < this.src.length) {
      const c = this.src.charAt(this.pos);
      if (c === 'j' || c === 'J') throw this.error('complex numbers are not supported');
      if (PyLexer.isIdentPart(c)) throw this.error('invalid number literal');
    }
  }
}
