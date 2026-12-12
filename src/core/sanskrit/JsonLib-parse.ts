/**
 * The reader of `json.loads`: a hand-written recursive descent parser, so that the result is the same on every
 * edition (JsonLib.java:3-11).
 *
 * @see sanskrit/JsonLib.java:158-400 at b066ee08c
 */
import { javaDigit } from './PyLexer-chars.js';
import { Memory } from './Memory.js';
import { PyDict } from './PyDict.js';
import { PyFloat } from './PyFloat.js';
import { PyList } from './PyList.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import { Types } from './Types.js';
import { INT_MAX } from './int-bounds.js';
import { MAX_DEPTH } from './JsonLib-limits.js';
import { isHighSurrogate, isLowSurrogate, toCodePoint } from '../utf16.js';
import { RECURSION_EXCEEDED_IN_JSON_DECODE } from './limit-messages.js';

const HEX_DIGITS = 4;
const INT_MIN = -2147483648;

/** The one-character escapes of a JSON string: `\"`, `\\`, `\/`, `\b`, `\f`, `\n`, `\r`, `\t` (JsonLib.java:306-326). */
const SIMPLE_ESCAPES: ReadonlyMap<string, string> = new Map([
  ['"', '"'],
  ['\\', '\\'],
  ['/', '/'],
  ['b', '\b'],
  ['f', '\f'],
  ['n', '\n'],
  ['r', '\r'],
  ['t', '\t'],
]);

/** A literal that was read. */
interface Literal {
  readonly value: unknown;
}

/** The literal names of JSON and their values, tried in this order (JsonLib.java:212-223). */
const LITERALS: ReadonlyArray<readonly [string, unknown]> = [
  ['true', true],
  ['false', false],
  ['null', PyNone.NONE],
];

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9' && ch.length === 1;
}

/** `Integer.parseInt(text)` of `-?digits`: `undefined` for the `NumberFormatException` (an int32 overflow). */
function parseInt32(text: string): number | undefined {
  const n = Number(text);
  return n < INT_MIN || n > INT_MAX ? undefined : n | 0;
}

/**
 * @see sanskrit/JsonLib.java:160-400 at b066ee08c
 */
export class JsonParser {
  private pos = 0;
  /** The units ({@link Memory}) of the values built so far. */
  units = 0;

  constructor(private readonly s: string) {}

  /** @see sanskrit/JsonLib.java:168-175 at b066ee08c */
  parse(): unknown {
    this.skipSpaces();
    const result = this.value(0);
    this.skipSpaces();
    if (this.pos < this.s.length) throw this.error('Extra data');
    return result;
  }

  private error(message: string): Error {
    return PyOps.err(Types.VALUE_ERROR, `${message}: char ${this.pos}`);
  }

  private at(i: number): string {
    return this.s.charAt(i);
  }

  private skipSpaces(): void {
    while (this.pos < this.s.length) {
      const ch = this.at(this.pos);
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') this.pos++;
      else break;
    }
  }

  private built(n: number): void {
    this.units += n;
    Memory.checkBuilt(this.units);
  }

  /** @see sanskrit/JsonLib.java:199-227 at b066ee08c */
  private value(depth: number): unknown {
    this.built(Memory.OBJECT + Memory.SLOT);
    if (depth > MAX_DEPTH) {
      throw PyOps.err(Types.RECURSION_ERROR, RECURSION_EXCEEDED_IN_JSON_DECODE);
    }
    if (this.pos >= this.s.length) throw this.error('Expecting value');
    const ch = this.at(this.pos);
    if (ch === '{') return this.object(depth);
    if (ch === '[') return this.array(depth);
    if (ch === '"') return this.string();
    const literal = this.literal();
    if (literal !== undefined) return literal.value;
    if (ch === '-' || isDigit(ch)) return this.number();
    throw this.error('Expecting value');
  }

  /** `true`, `false`, `null` at the position (JsonLib.java:212-223). */
  private literal(): Literal | undefined {
    for (const [text, value] of LITERALS) {
      if (this.s.startsWith(text, this.pos)) {
        this.pos += text.length;
        return { value };
      }
    }
    return undefined;
  }

  /** The next character is `c`: take it (JsonLib.java:250-257, 274-281). */
  private take(c: string): boolean {
    if (this.pos < this.s.length && this.at(this.pos) === c) {
      this.pos++;
      return true;
    }
    return false;
  }

  /** @see sanskrit/JsonLib.java:229-260 at b066ee08c */
  private object(depth: number): PyDict {
    const dict = new PyDict();
    this.pos++; // {
    this.skipSpaces();
    if (this.take('}')) return dict;
    for (;;) {
      this.skipSpaces();
      if (this.pos >= this.s.length || this.at(this.pos) !== '"') {
        throw this.error('Expecting property name enclosed in double quotes');
      }
      const key = this.string();
      this.skipSpaces();
      if (!this.take(':')) throw this.error("Expecting ':' delimiter");
      this.skipSpaces();
      this.built(Memory.ENTRY);
      dict.put(key, this.value(depth + 1));
      this.skipSpaces();
      if (this.take(',')) continue;
      if (this.take('}')) return dict;
      throw this.error("Expecting ',' delimiter");
    }
  }

  /** @see sanskrit/JsonLib.java:262-284 at b066ee08c */
  private array(depth: number): PyList {
    const items: unknown[] = [];
    this.pos++; // [
    this.skipSpaces();
    if (this.take(']')) return new PyList(items);
    for (;;) {
      this.skipSpaces();
      items.push(this.value(depth + 1));
      this.skipSpaces();
      if (this.take(',')) continue;
      if (this.take(']')) return new PyList(items);
      throw this.error("Expecting ',' delimiter");
    }
  }

  /** Four hex digits at `from`, as `Character.digit` reads them; -1 if one is not (JsonLib.java:330-336,340-344). */
  private hex4(from: number): number {
    let code = 0;
    for (let k = 0; k < HEX_DIGITS; k++) {
      const digit = javaDigit(this.at(from + k), 16);
      if (digit < 0) return -1;
      code = code * 16 + digit;
    }
    return code;
  }

  /** After `\u`: the character the escape stands for; a pair of escapes is one character (JsonLib.java:327-351). */
  private unicodeEscape(): string {
    if (this.pos + 4 > this.s.length) throw this.error('Invalid \\uXXXX escape');
    let code = this.hex4(this.pos);
    if (code < 0) throw this.error('Invalid \\uXXXX escape');
    this.pos += 4;
    // a pair of escapes is one character, a lone surrogate stays one
    if (isHighSurrogate(code) && this.s.startsWith('\\u', this.pos) && this.pos + 6 <= this.s.length) {
      const low = this.hex4(this.pos + 2);
      if (isLowSurrogate(low)) {
        code = toCodePoint(code, low);
        this.pos += 6;
      }
    }
    return PyStr.ofCp(code);
  }

  /** @see sanskrit/JsonLib.java:286-356 at b066ee08c */
  private string(): string {
    this.pos++; // opening quote
    let sb = '';
    for (;;) {
      if (this.pos >= this.s.length) throw this.error('Unterminated string starting at');
      const ch = this.at(this.pos++);
      if (ch === '"') {
        this.built(sb.length);
        return sb;
      }
      if (ch.charCodeAt(0) < 0x20) throw this.error('Invalid control character at');
      if (ch !== '\\') {
        sb += ch;
        continue;
      }
      if (this.pos >= this.s.length) throw this.error('Unterminated string starting at');
      sb += this.escape(this.at(this.pos++));
    }
  }

  /** The text of the escape `\esc` (JsonLib.java:305-354). */
  private escape(esc: string): string {
    const simple = SIMPLE_ESCAPES.get(esc);
    if (simple !== undefined) return simple;
    if (esc === 'u') return this.unicodeEscape();
    throw this.error('Invalid \\escape');
  }

  private skipDigits(from: number): number {
    let p = from;
    while (p < this.s.length && isDigit(this.at(p))) p++;
    return p;
  }

  /** The `.digits` part, or `undefined` (JsonLib.java:370-375). */
  private fraction(): boolean {
    if (this.pos + 1 < this.s.length && this.at(this.pos) === '.' && isDigit(this.at(this.pos + 1))) {
      this.pos = this.skipDigits(this.pos + 1);
      return true;
    }
    return false;
  }

  /** The `e[+-]digits` part (JsonLib.java:376-386). */
  private exponent(): boolean {
    if (!(this.pos < this.s.length && (this.at(this.pos) === 'e' || this.at(this.pos) === 'E'))) return false;
    let p = this.pos + 1;
    if (p < this.s.length && (this.at(p) === '+' || this.at(p) === '-')) p++;
    if (!(p < this.s.length && isDigit(this.at(p)))) return false;
    this.pos = this.skipDigits(p);
    return true;
  }

  /** @see sanskrit/JsonLib.java:358-395 at b066ee08c */
  private number(): unknown {
    const start = this.pos;
    if (this.at(this.pos) === '-') this.pos++;
    if (this.pos >= this.s.length || !isDigit(this.at(this.pos))) throw this.error('Expecting value');
    if (this.at(this.pos) === '0') this.pos++;
    else this.pos = this.skipDigits(this.pos);
    const hasFraction = this.fraction();
    const hasExponent = this.exponent();
    const text = this.s.slice(start, this.pos);
    if (hasFraction || hasExponent) return new PyFloat(Number(text));
    const n = parseInt32(text);
    if (n === undefined) {
      throw PyOps.err(Types.OVERFLOW, 'integer overflow (this interpreter has 32-bit integers)');
    }
    return n;
  }
}
