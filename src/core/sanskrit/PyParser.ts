/**
 * Recursive descent parser for the Python subset described in upstream's
 * `PYTHON_PREPROCESSOR.md` (at the root of the PlantUML repository, pin
 * b066ee08c; not copied here). It builds a tree shaped like CPython's `ast`.
 * Constructs of Python that are outside the subset are reported as syntax
 * errors.
 *
 * The class holds the state and the token helpers; the grammar is in free
 * functions that take the parser (D1, D4: `PyParser.java` is 1494 lines):
 * `PyParser-statements.ts` (compound statements, parameters),
 * `PyParser-simple.ts` (simple statements, imports, assignment targets),
 * `PyParser-expressions.ts` (operators, calls, subscripts),
 * `PyParser-atoms.ts` (atoms, displays, comprehensions) and
 * `PyParser-strings.ts` (strings, f-strings, escapes). The fields are public
 * for them; nothing else touches them.
 *
 * @see sanskrit/PyParser.java:11-1494 at b066ee08c
 */
import type * as Ast from './Ast.js';
import { PyLexer } from './PyLexer.js';
import { module } from './PyParser-statements.js';
import { PySyntaxError } from './PySyntaxError.js';
import { Token } from './Token.js';

/**
 * Nesting limit, so that hostile input cannot overflow the stack.
 *
 * @see sanskrit/PyParser.java:13-13 at b066ee08c
 */
const MAX_DEPTH = 200;

export class PyParser {
  /**
   * The tokens of the source, ending in END.
   *
   * @see sanskrit/PyParser.java:15-20 at b066ee08c
   */
  readonly tokens: readonly Token[];
  /**
   * The index of the next token (Java `p`). Mutated by `next`.
   *
   * @see sanskrit/PyParser.java:15-20 at b066ee08c
   */
  p = 0;
  /**
   * The nesting level, counted by `enter` and given back by plain decrements.
   *
   * @see sanskrit/PyParser.java:15-20 at b066ee08c
   */
  depth = 0;
  /**
   * The nesting of the format spec being parsed, in an f-string.
   *
   * @see sanskrit/PyParser.java:15-20 at b066ee08c
   */
  specDepth = 0;
  /**
   * True while the parameters of a lambda are read (no annotations there).
   *
   * @see sanskrit/PyParser.java:410-410 at b066ee08c
   */
  isLambdaParameters = false;

  /**
   * Use {@link PyParser.parse}; the f-string reader builds a parser of its own
   * for each field (`PyParser-strings.ts`).
   *
   * @see sanskrit/PyParser.java:11-1494 at b066ee08c
   */
  constructor(tokens: readonly Token[]) {
    this.tokens = tokens;
  }

  /**
   * Parses a whole source file into a `Module` node.
   *
   * @see sanskrit/PyParser.java:25-29 at b066ee08c
   */
  static parse(source: string): Ast.Module {
    return module(new PyParser(PyLexer.tokenize(source)));
  }

  // ------------------------------------------------------------ helpers

  /**
   * @see sanskrit/PyParser.java:33-35 at b066ee08c
   */
  peek(): Token {
    return this.tokens[this.p]!;
  }

  /**
   * @see sanskrit/PyParser.java:37-40 at b066ee08c
   */
  peekAt(offset: number): Token {
    const i = this.p + offset;
    return i < this.tokens.length ? this.tokens[i]! : this.tokens[this.tokens.length - 1]!;
  }

  /**
   * @see sanskrit/PyParser.java:42-47 at b066ee08c
   */
  next(): Token {
    const t = this.tokens[this.p]!;
    if (t.kind !== Token.END) this.p++;
    return t;
  }

  /**
   * Counts one more level of nesting. The levels are given back by plain
   * decrements, not by finally blocks: after a syntax error the parser is
   * thrown away, and the one of an f-string is another instance.
   *
   * @see sanskrit/PyParser.java:49-57 at b066ee08c
   */
  enter(): void {
    if (++this.depth > MAX_DEPTH) throw this.error('too many levels of nesting');
  }

  /**
   * @see sanskrit/PyParser.java:59-62 at b066ee08c
   */
  error(message: string): PySyntaxError {
    const t = this.peek();
    return new PySyntaxError(message, t.line, t.col);
  }

  /**
   * @see sanskrit/PyParser.java:64-67 at b066ee08c
   */
  invalid(): PySyntaxError {
    const t = this.peek();
    return new PySyntaxError(`invalid syntax near '${t.toString()}'`, t.line, t.col);
  }

  /**
   * @see sanskrit/PyParser.java:69-71 at b066ee08c
   */
  isOp(op: string): boolean {
    return this.peek().isOp(op);
  }

  /**
   * @see sanskrit/PyParser.java:73-75 at b066ee08c
   */
  isKw(kw: string): boolean {
    return this.peek().isKeyword(kw);
  }

  /**
   * @see sanskrit/PyParser.java:77-83 at b066ee08c
   */
  acceptOp(op: string): boolean {
    if (this.isOp(op)) {
      this.next();
      return true;
    }
    return false;
  }

  /**
   * @see sanskrit/PyParser.java:85-91 at b066ee08c
   */
  acceptKw(kw: string): boolean {
    if (this.isKw(kw)) {
      this.next();
      return true;
    }
    return false;
  }

  /**
   * @see sanskrit/PyParser.java:93-97 at b066ee08c
   */
  expectOp(op: string): Token {
    if (!this.isOp(op)) throw this.error(`expected '${op}' but found '${this.peek().toString()}'`);
    return this.next();
  }

  /**
   * @see sanskrit/PyParser.java:99-103 at b066ee08c
   */
  expectKw(kw: string): Token {
    if (!this.isKw(kw)) throw this.error(`expected '${kw}' but found '${this.peek().toString()}'`);
    return this.next();
  }

  /**
   * @see sanskrit/PyParser.java:105-111 at b066ee08c
   */
  expectName(): string {
    const t = this.peek();
    if (t.kind !== Token.NAME) throw this.error(`expected a name but found '${t.toString()}'`);
    this.next();
    return t.text;
  }

  /**
   * @see sanskrit/PyParser.java:113-119 at b066ee08c
   */
  expectNewline(): void {
    const t = this.peek();
    if (t.kind === Token.NEWLINE) this.next();
    else if (t.kind !== Token.END) throw this.error(`expected end of line but found '${t.toString()}'`);
  }
}
