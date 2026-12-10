/**
 * A lexical token of the Python subset, and the value of a string literal token.
 *
 * @see sanskrit/Token.java:4-67 at b066ee08c
 */
import type { PyFloat } from './PyFloat.js';

/**
 * A string literal: its source body and prefix flags.
 *
 * @see sanskrit/Token.java:55-66 at b066ee08c
 */
export class StringLit {
  constructor(
    readonly body: string,
    readonly raw: boolean,
    readonly fstring: boolean,
  ) {}
}

/**
 * The value of a token: a NUMBER holds a `bigint` (Java `Long`, exact up to
 * 2^63-1, D5) or a `PyFloat` (Java `Double`, D2); a STRING holds a
 * {@link StringLit}; the other kinds hold `undefined` (Java `null`).
 *
 * @see sanskrit/Token.java:20 at b066ee08c
 */
export type TokenValue = bigint | PyFloat | StringLit | undefined;

/**
 * A lexical token of the Python subset.
 *
 * @see sanskrit/Token.java:4-67 at b066ee08c
 */
export class Token {
  /** @see sanskrit/Token.java:5 at b066ee08c */
  static readonly NAME = 1;
  /** @see sanskrit/Token.java:6 at b066ee08c */
  static readonly KEYWORD = 2;
  /** @see sanskrit/Token.java:7 at b066ee08c */
  static readonly NUMBER = 3;
  /** @see sanskrit/Token.java:8 at b066ee08c */
  static readonly STRING = 4;
  /** @see sanskrit/Token.java:9 at b066ee08c */
  static readonly OP = 5;
  /** @see sanskrit/Token.java:10 at b066ee08c */
  static readonly NEWLINE = 6;
  /** @see sanskrit/Token.java:11 at b066ee08c */
  static readonly INDENT = 7;
  /** @see sanskrit/Token.java:12 at b066ee08c */
  static readonly DEDENT = 8;
  /** @see sanskrit/Token.java:13 at b066ee08c */
  static readonly END = 9;

  /**
   * @param text The name, keyword or operator; the source text for the other kinds.
   * @see sanskrit/Token.java:23-29 at b066ee08c
   */
  constructor(
    readonly kind: number,
    readonly text: string,
    readonly line: number,
    readonly col: number,
    readonly value: TokenValue = undefined,
  ) {}

  /** @see sanskrit/Token.java:31-33 at b066ee08c */
  isOp(op: string): boolean {
    return this.kind === Token.OP && this.text === op;
  }

  /** @see sanskrit/Token.java:35-37 at b066ee08c */
  isKeyword(kw: string): boolean {
    return this.kind === Token.KEYWORD && this.text === kw;
  }

  /** Java `toString()`, which the parser's messages concatenate (`"near '" + t + "'"`). @see sanskrit/Token.java:39-53 at b066ee08c */
  toString(): string {
    switch (this.kind) {
      case Token.NEWLINE:
        return 'NEWLINE';
      case Token.INDENT:
        return 'INDENT';
      case Token.DEDENT:
        return 'DEDENT';
      case Token.END:
        return 'END';
      default:
        return this.text;
    }
  }
}
