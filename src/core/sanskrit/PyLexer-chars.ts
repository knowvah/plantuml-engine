/**
 * The keyword and operator tables of the lexer, and the JDK character and number predicates `PyLexer` calls
 * (`Character.isLetter`, `isDigit`, `digit`, `Long.parseLong`), ported to the
 * JDK definitions for a UTF-16 unit (see task-contract "Java -> TypeScript
 * pitfalls"). Split from `PyLexer.ts` for the 500-line limit (D4). The category
 * data is the JS runtime's (Unicode 17 on Node 26), not JDK 21's (Unicode 15):
 * maintainer ruling 2026-12-10 (#214 review), recorded in DIVERGENCES.md.
 *
 * @see sanskrit/PyLexer.java:15-24,168-174,264,271,308 at b066ee08c
 */

/**
 * Keywords. Membership only (Java `HashSet`, PyLexer.java:15): its iteration
 * order is never observed, so a `Set` is exact.
 *
 * @see sanskrit/PyLexer.java:15-19 at b066ee08c
 */
export const KEYWORDS: ReadonlySet<string> = new Set([
  'False',
  'None',
  'True',
  'and',
  'as',
  'assert',
  'async',
  'await',
  'break',
  'class',
  'continue',
  'def',
  'del',
  'elif',
  'else',
  'except',
  'finally',
  'for',
  'from',
  'global',
  'if',
  'import',
  'in',
  'is',
  'lambda',
  'nonlocal',
  'not',
  'or',
  'pass',
  'raise',
  'return',
  'try',
  'while',
  'with',
  'yield',
]);

/** @see sanskrit/PyLexer.java:21 at b066ee08c */
export const OPS3: readonly string[] = ['**=', '//=', '>>=', '<<=', '...'];
/** @see sanskrit/PyLexer.java:22-23 at b066ee08c */
export const OPS2: readonly string[] = [
  '**',
  '//',
  '>>',
  '<<',
  '<=',
  '>=',
  '==',
  '!=',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '&=',
  '|=',
  '^=',
  '->',
  ':=',
  '@=',
];
/** @see sanskrit/PyLexer.java:24 at b066ee08c */
export const OPS1 = '+-*/%&|^~<>()[]{},:.;=@';

/** `Long.MAX_VALUE`: `Long.parseLong` rejects more (PyLexer.java:271,308). */
const LONG_MAX = 9223372036854775807n;

/** Java `Character.isLetter(char)`: Lu, Ll, Lt, Lm, Lo; a lone surrogate unit is none. */
export const LETTER = /^\p{L}$/u;
/** Java `Character.isDigit(char)`: category Nd. */
export const DECIMAL_DIGIT = /^\p{Nd}$/u;

/** The first code unit that is not ASCII. */
const ASCII_LIMIT = 128;

/**
 * `LETTER.test(c)` for one UTF-16 unit, without the regex for an ASCII unit: of the 128 ASCII units, `\p{L}` is
 * exactly `A-Z` and `a-z` (the test of PyLexer.test.ts runs all 128 against the regex).
 */
export function isLetter(c: string): boolean {
  const code = c.charCodeAt(0);
  if (c.length === 1 && code < ASCII_LIMIT) return (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a);
  return LETTER.test(c);
}

/** `DECIMAL_DIGIT.test(c)` for one UTF-16 unit, without the regex for an ASCII unit: of the ASCII units, `\p{Nd}` is `0-9`. */
export function isDecimalDigit(c: string): boolean {
  const code = c.charCodeAt(0);
  if (c.length === 1 && code < ASCII_LIMIT) return code >= 0x30 && code <= 0x39;
  return DECIMAL_DIGIT.test(c);
}

/** The ranges of units `Character.digit` gives a value to besides category Nd: first, last, value of the first. */
const DIGIT_RANGES: readonly (readonly [number, number, number])[] = [
  [0x30, 0x39, 0], // 0-9
  [0x61, 0x7a, 10], // a-z
  [0x41, 0x5a, 10], // A-Z
  [0xff21, 0xff3a, 10], // fullwidth A-Z
  [0xff41, 0xff5a, 10], // fullwidth a-z
];

/**
 * The value 0-9 of a BMP unit of category Nd. Every BMP run of Nd units is ten
 * units long, starting at a zero, so the value is the distance to the start of
 * its run.
 */
// PyLexer-chars.test.ts checks this against JDK 21's Character.digit over every BMP unit.
function decimalDigitValue(code: number): number {
  let start = code;
  while (DECIMAL_DIGIT.test(String.fromCharCode(start - 1))) start--;
  return (code - start) % 10;
}

/** The value of a unit as a digit in any radix, or -1. */
function digitValue(c: string): number {
  const code = c.charCodeAt(0);
  const range = DIGIT_RANGES.find(([first, last]) => code >= first && code <= last);
  if (range !== undefined) return code - range[0] + range[2];
  return DECIMAL_DIGIT.test(c) ? decimalDigitValue(code) : -1;
}

/** Java `Character.digit(c, radix)` for a UTF-16 unit; -1 if it is no digit of the radix. */
export function javaDigit(c: string, radix: number): number {
  const value = digitValue(c);
  return value >= 0 && value < radix ? value : -1;
}

/** Java `Long.parseLong(digits, radix)` for digits with no sign; `undefined` for a `NumberFormatException`. */
export function parseLong(digits: string, radix: number): bigint | undefined {
  if (digits.length === 0) return undefined;
  let v = 0n;
  const r = BigInt(radix);
  for (let i = 0; i < digits.length; i++) {
    const d = javaDigit(digits.charAt(i), radix);
    if (d < 0) return undefined;
    v = v * r + BigInt(d);
    if (v > LONG_MAX) return undefined;
  }
  return v;
}
