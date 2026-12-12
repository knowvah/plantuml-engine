/**
 * The string literals of the parser: adjacent literals, f-strings (literal
 * parts, replacement fields, conversions, format specs). Functions of `PyParser`'s grammar that take
 * the parser (D1); a helper `<name>_<part>` is a piece of `<name>` cut at a
 * statement boundary (D4). The escape decoder is `PyParser-escapes.ts`. Java's `StringBuilder` is a `string[]` of chunks
 * where `PyStr.appendCp` needs one or a builder is reset (`flushLiteral`).
 *
 * @see sanskrit/PyParser.java:1195-1493 at b066ee08c
 */
import * as Ast from './Ast.js';
import { PyLexer } from './PyLexer.js';
import { unescape } from './PyParser-escapes.js';
// Code review: PyParser -> statements -> expressions -> atoms -> strings -> PyParser is a runtime import cycle that is safe only while no module evaluates the imported bindings at load time. Revisit if a top-level initializer or class extends in this chain starts using PyParser/testList.
import { testList } from './PyParser-expressions.js';
import { PyParser } from './PyParser.js';
import { PySyntaxError } from './PySyntaxError.js';
import { Token, type StringLit } from './Token.js';

/**
 * A part of a string being read: a literal text, or a `FormattedValue` (Java `Object`).
 *
 * @see sanskrit/PyParser.java:1195-1232 at b066ee08c
 */
type Part = string | Ast.Expr;

/**
 * The limit of the nesting of format specs in an f-string: "no deeper" than a spec of a spec.
 *
 * @see sanskrit/PyParser.java:1279-1363 at b066ee08c
 */
const MAX_SPEC_DEPTH = 2;
/** The prefix of every f-string syntax error (PyParser.java:1258-1379). */
const FSTRING = 'f-string: ';
/** The error of a replacement field that does not end in `}` (PyParser.java:1315,1324,1347,1360). */
const MSG_EXPECTING_BRACE = `${FSTRING}expecting '}'`;
/**
 * The conversion of a field with no `!r`, `!s` or `!a` (`long conversion = -1`).
 *
 * @see sanskrit/PyParser.java:1320 at b066ee08c
 */
const NO_CONVERSION = -1;

/**
 * @see sanskrit/PyParser.java:1195-1232 at b066ee08c
 */
export function strings(ps: PyParser): Ast.Expr {
  const first = ps.peek();
  const parts: Part[] = [];
  let anyF = false;
  while (ps.peek().kind === Token.STRING) {
    const t = ps.next();
    // PyLexer.string() gives every STRING token a StringLit
    const lit = t.value as StringLit;
    if (lit.fstring) {
      anyF = true;
      fstringParts(ps, lit.body, { raw: lit.raw, t, firstLine: t.line, out: parts, lines: new LineCounter(lit.body) });
    } else {
      parts.push(lit.raw ? lit.body : unescape(lit.body, t));
    }
  }
  const merged = strings_merge(parts, anyF);
  if (!anyF) return new Ast.Constant(first.line, first.col, merged.length === 0 ? '' : (merged[0] as string));
  const values: Ast.Expr[] = merged.map((part) =>
    typeof part === 'string' ? new Ast.Constant(first.line, first.col, part) : part,
  );
  return new Ast.JoinedStr(first.line, first.col, values);
}

/**
 * Merges adjacent literal parts.
 *
 * @see sanskrit/PyParser.java:1195-1232 at b066ee08c
 */
function strings_merge(parts: readonly Part[], anyF: boolean): Part[] {
  const merged: Part[] = [];
  let pending: string | undefined;
  for (const part of parts) {
    if (typeof part === 'string') {
      pending = (pending ?? '') + part;
    } else {
      if (pending !== undefined && pending.length > 0) merged.push(pending);
      pending = undefined;
      merged.push(part);
    }
  }
  if (pending !== undefined && (pending.length > 0 || !anyF)) merged.push(pending);
  return merged;
}

/**
 * What the readers of one f-string body share: the prefix, the token the
 * errors point at, the line of the first char of the body, and the parts
 * being collected (Java passes them as parameters; the complexity hook
 * allows five).
 *
 * @see sanskrit/PyParser.java:1234-1269 at b066ee08c
 */
interface FieldContext {
  readonly raw: boolean;
  readonly t: Token;
  readonly firstLine: number;
  readonly out: Part[];
  /** The line-feed count of the body, advanced as the fields are read left to right. */
  readonly lines: LineCounter;
}

/**
 * Splits the body of an f-string into literal Strings and FormattedValue
 * nodes. `firstLine` is the line of the first char of the body: the
 * expressions of the fields are parsed with their own line, so that an error
 * in one is reported there.
 *
 * @see sanskrit/PyParser.java:1234-1269 at b066ee08c
 */
function fstringParts(ps: PyParser, body: string, ctx: FieldContext): void {
  const lit: string[] = [];
  let i = 0;
  const len = body.length;
  while (i < len) {
    const c = body.charAt(i);
    if (c === '{') {
      i = fstringParts_open(ps, body, i, ctx, lit);
    } else if (c === '}') {
      i = fstringParts_close(body, i, lit, ctx.t);
    } else if (c === '\\' && !ctx.raw && i + 1 < len) {
      lit.push(c + body.charAt(i + 1));
      i += 2;
    } else {
      lit.push(c);
      i++;
    }
  }
  flushLiteral(lit, ctx);
}

/**
 * The `{` arm of `fstringParts`: `{{` or a replacement field; returns the next index.
 *
 * @see sanskrit/PyParser.java:1234-1269 at b066ee08c
 */
function fstringParts_open(ps: PyParser, body: string, i: number, ctx: FieldContext, lit: string[]): number {
  if (i + 1 < body.length && body.charAt(i + 1) === '{') {
    lit.push('{');
    return i + 2;
  }
  flushLiteral(lit, ctx);
  return replacementField(ps, body, i + 1, ctx);
}

/**
 * The `}` arm of `fstringParts`: `}}` or an error; returns the next index.
 *
 * @see sanskrit/PyParser.java:1234-1269 at b066ee08c
 */
function fstringParts_close(body: string, i: number, lit: string[], t: Token): number {
  if (i + 1 < body.length && body.charAt(i + 1) === '}') {
    lit.push('}');
    return i + 2;
  }
  throw new PySyntaxError(`${FSTRING}single '}' is not allowed`, t.line, t.col);
}

/**
 * Moves the literal text read so far to `ctx.out` and empties `lit` (Java
 * resets the builder with `setLength(0)`).
 *
 * @see sanskrit/PyParser.java:1271-1277 at b066ee08c
 */
function flushLiteral(lit: string[], ctx: FieldContext): void {
  if (lit.length === 0) return;
  const s = lit.join('');
  ctx.out.push(ctx.raw ? s : unescape(s, ctx.t));
  lit.length = 0;
}

/**
 * The part of a replacement field after its expression: a value and the index it ends at.
 *
 * @see sanskrit/PyParser.java:1279-1363 at b066ee08c
 */
interface FieldStep<T> {
  readonly value: T;
  readonly next: number;
}

/**
 * Parses a replacement field whose expression starts at `i`; returns the
 * index after '}'.
 *
 * @see sanskrit/PyParser.java:1279-1363 at b066ee08c
 */
function replacementField(ps: PyParser, body: string, i: number, ctx: FieldContext): number {
  const { t } = ctx;
  const len = body.length;
  const start = i;
  i = replacementField_scan(body, i, t);
  if (i >= len) throw new PySyntaxError(MSG_EXPECTING_BRACE, t.line, t.col);
  const exprText = body.substring(start, i);
  // Java's String.trim() strips every char up to U+0020, not Unicode whitespace
  if (/^[\u0000-\u0020]*$/.test(exprText)) {
    throw new PySyntaxError(`${FSTRING}empty expression not allowed`, t.line, t.col);
  }
  const value = subExpression(ps, exprText, t, ctx.firstLine + ctx.lines.before(start));
  const conv = replacementField_conversion(body, i, t);
  const spec = replacementField_spec(ps, body, conv.next, ctx);
  i = spec.next;
  if (i >= len || body.charAt(i) !== '}') throw new PySyntaxError(MSG_EXPECTING_BRACE, t.line, t.col);
  ctx.out.push(new Ast.FormattedValue(t.line, t.col, value, conv.value, spec.value));
  return i + 1;
}

/**
 * The scan of the expression of a field, up to its `}`, `!` or `:`.
 *
 * @see sanskrit/PyParser.java:1279-1363 at b066ee08c
 */
function replacementField_scan(body: string, i: number, t: Token): number {
  const len = body.length;
  let depth = 0;
  while (i < len) {
    const c = body.charAt(i);
    if (c === "'" || c === '"') {
      i = replacementField_quoted(body, i, c, t);
      continue;
    }
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) {
      if (depth === 0) break;
      depth--;
    } else if (depth === 0 && replacementField_ends(body, i, c, t)) break;
    i++;
  }
  return i;
}

/**
 * Skips a quoted string inside the expression of a field; returns the index after it.
 *
 * @see sanskrit/PyParser.java:1279-1363 at b066ee08c
 */
function replacementField_quoted(body: string, i: number, quote: string, t: Token): number {
  const len = body.length;
  let j = i + 1;
  while (j < len && body.charAt(j) !== quote) {
    if (body.charAt(j) === '\\') j++;
    j++;
  }
  if (j >= len) throw new PySyntaxError(`${FSTRING}unterminated string`, t.line, t.col);
  return j + 1;
}

/**
 * The three `depth == 0` arms of the scan: a `!` that is not `!=` and a `:`
 * end the expression; an `=` specifier is an error; anything else goes on.
 *
 * @see sanskrit/PyParser.java:1279-1363 at b066ee08c
 */
function replacementField_ends(body: string, i: number, c: string, t: Token): boolean {
  const len = body.length;
  if (c === '!' && !(i + 1 < len && body.charAt(i + 1) === '=')) return true;
  if (c === ':') return true;
  // Code review: charAt(i - 1) is '' at i = 0, so includes('') is true here, where Java would throw; the scan never reaches '=' at i = 0. Revisit if the field scan can start on '='.
  if (c === '=' && i + 1 < len && '!:}'.includes(body.charAt(i + 1)) && !'=!<>'.includes(body.charAt(i - 1))) {
    throw new PySyntaxError(`${FSTRING}the '=' specifier is not supported`, t.line, t.col);
  }
  return false;
}

/**
 * The `!r`, `!s` or `!a` of a field: the code of the letter, or {@link NO_CONVERSION}.
 *
 * @see sanskrit/PyParser.java:1279-1363 at b066ee08c
 */
function replacementField_conversion(body: string, i: number, t: Token): FieldStep<number> {
  if (body.charAt(i) !== '!') return { value: NO_CONVERSION, next: i };
  if (i + 1 >= body.length) throw new PySyntaxError(MSG_EXPECTING_BRACE, t.line, t.col);
  const conv = body.charAt(i + 1);
  if (conv !== 'r' && conv !== 's' && conv !== 'a') {
    throw new PySyntaxError(`${FSTRING}invalid conversion character`, t.line, t.col);
  }
  return { value: conv.charCodeAt(0), next: i + 2 };
}

/**
 * The `:spec` of a field: a `JoinedStr`, or `undefined`.
 *
 * @see sanskrit/PyParser.java:1279-1363 at b066ee08c
 */
function replacementField_spec(
  ps: PyParser,
  body: string,
  i: number,
  ctx: FieldContext,
): FieldStep<Ast.Expr | undefined> {
  const { t } = ctx;
  if (!(i < body.length && body.charAt(i) === ':')) return { value: undefined, next: i };
  const specStart = i + 1;
  i = replacementField_specEnd(body, specStart);
  if (i >= body.length) throw new PySyntaxError(MSG_EXPECTING_BRACE, t.line, t.col);
  // as CPython: the spec of a field may have fields, and their specs too, no deeper
  if (++ps.specDepth > MAX_SPEC_DEPTH) {
    throw new PySyntaxError(`${FSTRING}expressions nested too deeply`, t.line, t.col);
  }
  const specParts: Part[] = [];
  const specBody = body.substring(specStart, i);
  const specCtx = {
    raw: ctx.raw,
    t,
    firstLine: ctx.firstLine + ctx.lines.before(specStart),
    out: specParts,
    lines: new LineCounter(specBody),
  };
  fstringParts(ps, specBody, specCtx);
  ps.specDepth--;
  const specValues: Ast.Expr[] = specParts.map((part) =>
    typeof part === 'string' ? new Ast.Constant(t.line, t.col, part) : part,
  );
  return { value: new Ast.JoinedStr(t.line, t.col, specValues), next: i };
}

/**
 * The index of the `}` that ends a format spec starting at `i`, or the length of `body`.
 *
 * @see sanskrit/PyParser.java:1279-1363 at b066ee08c
 */
function replacementField_specEnd(body: string, i: number): number {
  const len = body.length;
  let d = 0;
  while (i < len) {
    const c = body.charAt(i);
    if (c === '{') d++;
    else if (c === '}') {
      if (d === 0) break;
      d--;
    }
    i++;
  }
  return i;
}

/**
 * The number of line feeds of a text before an index (Java's `newlines(text, end)` rescans the text from 0 for
 * each field, quadratic in the fields of a body; this port-only counter advances from the last index asked, so a
 * body is scanned once, with the same answers). Asked indexes only grow within a body; an
 * earlier one restarts from 0.
 *
 * @see sanskrit/PyParser.java:1365-1372 at b066ee08c
 */
export class LineCounter {
  private pos = 0;
  private count = 0;

  constructor(private readonly text: string) {}

  before(end: number): number {
    if (end < this.pos) {
      this.pos = 0;
      this.count = 0;
    }
    for (; this.pos < end; this.pos++) if (this.text.charAt(this.pos) === '\n') this.count++;
    return this.count;
  }
}

/**
 * @see sanskrit/PyParser.java:1374-1387 at b066ee08c
 */
function subExpression(ps: PyParser, text: string, t: Token, line: number): Ast.Expr {
  let sub: PyParser;
  try {
    sub = new PyParser(PyLexer.tokenize(`(${text}\n)`, line));
  } catch (e) {
    if (e instanceof PySyntaxError) throw new PySyntaxError(`${FSTRING}${e.message}`, t.line, t.col);
    throw e;
  }
  // the expression of a field is one more level, of the same nesting: f'{f"{f'{...}'}"}'
  ps.enter();
  sub.depth = ps.depth;
  const e = testListInParens(sub);
  ps.depth--;
  return e;
}

/**
 * Used for f-string fields: the tokens are '(' testlist NEWLINE? ')' END.
 *
 * @see sanskrit/PyParser.java:1389-1399 at b066ee08c
 */
function testListInParens(ps: PyParser): Ast.Expr {
  ps.expectOp('(');
  const e = testList(ps);
  ps.expectOp(')');
  if (ps.peek().kind === Token.NEWLINE) ps.next();
  if (ps.peek().kind !== Token.END) throw ps.invalid();
  return e;
}
