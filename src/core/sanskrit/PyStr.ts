/**
 * The strings of the interpreter. A Python str is a sequence of code points
 * while a JS string (like a Java String) is a sequence of UTF-16 units: a
 * character outside the Basic Multilingual Plane (an emoji) is one element
 * for Python and two units for the host. The rule "one character is one code
 * point" is written here, once.
 *
 * A PyStr is an immutable str: a string and what is learned about it once, on
 * demand: whether it has a character outside the BMP and, if it has, its code
 * points as an array, so that the length, the subscript and the slices are
 * then O(1) instead of a walk through the string. Almost all the strings have
 * no character outside the BMP, and for them a unit is a code point.
 *
 * The methods of the instance are indexed in code points; the offsets are
 * positions in units of the string.
 *
 * A lone surrogate is a character of a Python str (chr(0xD83D)), and two of
 * them side by side stay two characters. A string cannot say that: a high
 * surrogate followed by a low one is one character outside the BMP. So a lone
 * surrogate is never stored as itself: it is stored as two high surrogates,
 * the first one in D800..D81F and the second one in D900..D93F (see
 * {@link PyStr.appendCp}). With this form a string is still compared, hashed,
 * concatenated, cut at the limits of characters and searched as it is: a text
 * found in another one is always found at the limits of its characters.
 * Whatever reads the characters one by one goes through {@link PyStr.cpAt};
 * the text given to the host goes through {@link PyStr.external}.
 *
 * Both forms of a str exist, as in Java: a `PyStr` and a bare `string`
 * ({@link PyStr.is}). Java's `StringBuilder` is a `string[]` of chunks here
 * (`appendCp` pushes, the caller joins), the one idiom the later classes use.
 *
 * @see sanskrit/PyStr.java:31-336 at b066ee08c
 */
import { javaStringHashCode } from './java-hash.js';
import type { JavaObject } from './java-object.js';
import { PyList } from './PyList.js';
import { PyOps } from './PyOps.js';
import type { SliceRange } from './PyOps-subscript.js';
import { PySlice } from './PySlice.js';
import { PyTuple } from './PyTuple.js';
// isSurrogate is PyStr.java:134-136 (private there), shared with the other Character surrogate tests
import {
  isHighSurrogate,
  isLowSurrogate,
  isSurrogate,
  MIN_SUPPLEMENTARY_CODE_POINT,
  MIN_SURROGATE,
  toCodePoint,
} from '../utf16.js';

/** The first of the two high surrogates that store a lone surrogate (PyStr.java:132). */
const LONE_A = 0xd800;
/** The second (PyStr.java:132). */
const LONE_B = 0xd900;
/** The code points of ASCII (PyStr.java:39,67,270). */
const ASCII_LIMIT = 128;

/** True if the string has no surrogate, so that units are code points (PyStr.java:328-335). */
function bmpScan(s: string): boolean {
  for (let i = 0, n = s.length; i < n; i++) {
    const c = s.charCodeAt(i);
    if (isSurrogate(c)) return false;
  }
  return true;
}

export class PyStr implements JavaObject {
  /** The str "". @see sanskrit/PyStr.java:33 at b066ee08c */
  static readonly EMPTY: PyStr = new PyStr('');

  /** @see sanskrit/PyStr.java:35-42 at b066ee08c */
  private static readonly ASCII_STRS: readonly PyStr[] = PyStr.asciiStrs();

  private static asciiStrs(): PyStr[] {
    const table: PyStr[] = [];
    for (let i = 0; i < ASCII_LIMIT; i++) table.push(new PyStr(String.fromCharCode(i)));
    return table;
  }

  /** 0: not known yet, 1: no surrogate (a unit is a code point), 2: has surrogates. */
  private kind = 0;

  /** The code points, made once and only for a str with surrogates. */
  private codePoints: number[] | undefined;

  private constructor(
    /** The characters of the str, as the string that holds them. */
    readonly s: string,
  ) {}

  /**
   * The str of a value for which {@link PyStr.is} is true.
   * Java takes an `Object` and casts: the caller guarantees the value is a str.
   *
   * @see sanskrit/PyStr.java:57-60 at b066ee08c
   */
  static from(o: unknown): PyStr {
    return o instanceof PyStr ? o : PyStr.of(o as string);
  }

  /**
   * The str made of this string; the empty str and the ASCII characters are
   * shared.
   *
   * @see sanskrit/PyStr.java:62-70 at b066ee08c
   */
  static of(s: string): PyStr {
    const n = s.length;
    if (n === 0) return PyStr.EMPTY;
    const first = s.charCodeAt(0);
    if (n === 1 && first < ASCII_LIMIT) return PyStr.asciiStr(first);
    return new PyStr(s);
  }

  /** `ASCII_STRS[c]`, which exists for every `c` below 128. */
  private static asciiStr(c: number): PyStr {
    return PyStr.ASCII_STRS[c] as PyStr;
  }

  /**
   * True if the value is a str, in either of its two forms: a PyStr or a
   * bare string.
   *
   * @see sanskrit/PyStr.java:72-75 at b066ee08c
   */
  static is(o: unknown): o is PyStr | string {
    return o instanceof PyStr || typeof o === 'string';
  }

  /**
   * The characters of a value for which {@link PyStr.is} is true.
   * Java takes an `Object` and casts: the caller guarantees the value is a str.
   *
   * @see sanskrit/PyStr.java:77-80 at b066ee08c
   */
  static text(o: unknown): string {
    return o instanceof PyStr ? o.s : (o as string);
  }

  /**
   * The result of an operation on `model`: a PyStr if the model is one, else
   * the bare string.
   *
   * @see sanskrit/PyStr.java:82-85 at b066ee08c
   */
  static like(model: unknown, result: string): PyStr | string {
    return model instanceof PyStr ? PyStr.of(result) : result;
  }

  /**
   * The arguments with every PyStr replaced by its string, for the code that
   * works on strings: the array itself if there is none. `from` is the first
   * index looked at; the arguments before it are left as they are.
   *
   * @see sanskrit/PyStr.java:87-106 at b066ee08c
   */
  static unwrapArgs(a: unknown[], from = 0): unknown[] {
    let out: unknown[] | undefined;
    for (let i = from; i < a.length; i++) {
      const x = a[i];
      if (x instanceof PyStr) {
        out ??= a.slice();
        out[i] = x.s;
      }
    }
    return out ?? a;
  }

  /**
   * The result of a method of a str called on a PyStr, as PyStr: a string
   * becomes one, and so do the strings in a list or a tuple. The list or the
   * tuple is the one the method has just made, and is changed in place.
   *
   * @see sanskrit/PyStr.java:108-128 at b066ee08c
   */
  static wrap(r: unknown): unknown {
    if (typeof r === 'string') return PyStr.of(r);
    if (r instanceof PyList) PyStr.wrapItems(r.items);
    else if (r instanceof PyTuple) PyStr.wrapItems(r.items);
    return r;
  }

  /** The loop both arms of {@link PyStr.wrap} run (PyStr.java:117-125). */
  private static wrapItems(items: unknown[]): void {
    for (let i = 0; i < items.length; i++) {
      const x = items[i];
      if (typeof x === 'string') items[i] = PyStr.of(x);
    }
  }

  // ------------------------------------------------------------ code points of a string

  /**
   * The code point that starts at this offset; a lone surrogate is one.
   *
   * @see sanskrit/PyStr.java:138-149 at b066ee08c
   */
  static cpAt(s: string, i: number): number {
    const c = s.charCodeAt(i);
    if (!isHighSurrogate(c) || i + 1 >= s.length) return c;
    const d = s.charCodeAt(i + 1);
    if (isLowSurrogate(d)) return toCodePoint(c, d);
    if (c < LONE_A + 32 && d >= LONE_B && d < LONE_B + 64) return MIN_SURROGATE + (((c - LONE_A) << 6) | (d - LONE_B));
    return c;
  }

  /**
   * True if a lone surrogate, in its stored form of two units, starts at this
   * offset.
   *
   * @see sanskrit/PyStr.java:151-157 at b066ee08c
   */
  static loneAt(s: string, i: number): boolean {
    if (i + 1 >= s.length) return false;
    const c = s.charCodeAt(i);
    const d = s.charCodeAt(i + 1);
    return c >= LONE_A && c < LONE_A + 32 && d >= LONE_B && d < LONE_B + 64;
  }

  /**
   * The code point that ends at this offset.
   *
   * @see sanskrit/PyStr.java:159-166 at b066ee08c
   */
  static cpBefore(s: string, i: number): number {
    const d = s.charCodeAt(i - 1);
    if (!isSurrogate(d) || i < 2) return d;
    const cp = PyStr.cpAt(s, i - 2);
    return PyStr.cpSize(cp) === 2 ? cp : d;
  }

  /**
   * The number of units of a code point in a string: 2 outside the BMP and
   * for a lone surrogate.
   *
   * @see sanskrit/PyStr.java:168-171 at b066ee08c
   */
  static cpSize(cp: number): number {
    return cp >= MIN_SUPPLEMENTARY_CODE_POINT || isSurrogate(cp) ? 2 : 1;
  }

  /**
   * Appends one code point to the chunks of a string being built (Java's
   * `StringBuilder`); a lone surrogate goes in as its two stored units.
   *
   * @see sanskrit/PyStr.java:173-177 at b066ee08c
   */
  static appendCp(sb: string[], cp: number): string[] {
    if (isSurrogate(cp)) {
      sb.push(String.fromCharCode(LONE_A + ((cp - MIN_SURROGATE) >> 6), LONE_B + ((cp - MIN_SURROGATE) & 63)));
    } else sb.push(String.fromCodePoint(cp));
    return sb;
  }

  /**
   * The string of one code point.
   *
   * @see sanskrit/PyStr.java:179-184 at b066ee08c
   */
  static ofCp(cp: number): string {
    if (cp < MIN_SUPPLEMENTARY_CODE_POINT && !isSurrogate(cp)) return String.fromCharCode(cp);
    return PyStr.appendCp([], cp).join('');
  }

  /**
   * The number of code points of a string.
   *
   * @see sanskrit/PyStr.java:186-192 at b066ee08c
   */
  static cpCount(s: string): number {
    let n = 0;
    for (let i = 0; i < s.length; i += PyStr.cpSize(PyStr.cpAt(s, i))) n++;
    return n;
  }

  /**
   * Offset in units of the code point with the given index, which may be the
   * number of code points.
   *
   * @see sanskrit/PyStr.java:194-200 at b066ee08c
   */
  static offsetOf(s: string, cpIndex: number): number {
    let i = 0;
    for (let k = 0; k < cpIndex; k++) i += PyStr.cpSize(PyStr.cpAt(s, i));
    return i;
  }

  /**
   * True if the characters of the string contain this code point.
   *
   * @see sanskrit/PyStr.java:202-205 at b066ee08c
   */
  static containsCp(s: string, cp: number): boolean {
    return PyStr.cpSize(cp) === 1 ? s.indexOf(String.fromCharCode(cp)) >= 0 : s.includes(PyStr.ofCp(cp));
  }

  private static toCps(s: string): number[] {
    const c: number[] = [];
    for (let i = 0; i < s.length;) {
      const cp = PyStr.cpAt(s, i);
      c.push(cp);
      i += PyStr.cpSize(cp);
    }
    return c;
  }

  private static fromCps(c: readonly number[], from: number, count: number): string {
    const sb: string[] = [];
    for (let k = 0; k < count; k++) PyStr.appendCp(sb, c[from + k] as number);
    return sb.join('');
  }

  /**
   * The text for the host: a lone surrogate is given as the char it is. (Two
   * of them side by side are then one character for the host: a string cannot
   * say otherwise.)
   *
   * @see sanskrit/PyStr.java:221-236 at b066ee08c
   */
  static external(s: string): string {
    if (bmpScan(s)) return s;
    let sb = '';
    for (let i = 0; i < s.length;) {
      const cp = PyStr.cpAt(s, i);
      i += PyStr.cpSize(cp);
      sb += String.fromCodePoint(cp);
    }
    return sb;
  }

  /**
   * True if the str has no surrogate, so that units are code points.
   *
   * @see sanskrit/PyStr.java:238-246 at b066ee08c
   */
  isBmp(): boolean {
    let k = this.kind;
    if (k === 0) {
      k = bmpScan(this.s) ? 1 : 2;
      this.kind = k;
    }
    return k === 1;
  }

  private cps(): number[] {
    this.codePoints ??= PyStr.toCps(this.s);
    return this.codePoints;
  }

  /**
   * The code point with this index (Java's private instance `cpAt(int)`,
   * beside the static `cpAt(String, int)`).
   *
   * @see sanskrit/PyStr.java:257-259 at b066ee08c
   */
  private cpAt(index: number): number {
    return this.isBmp() ? this.s.charCodeAt(index) : (this.cps()[index] as number);
  }

  /**
   * The number of code points.
   *
   * @see sanskrit/PyStr.java:261-264 at b066ee08c
   */
  length(): number {
    return this.isBmp() ? this.s.length : this.cps().length;
  }

  /**
   * The one-character str with the given index, which must be in range.
   *
   * @see sanskrit/PyStr.java:266-273 at b066ee08c
   */
  charAt(index: number): PyStr {
    if (this.isBmp()) {
      const c = this.s.charCodeAt(index);
      return c < ASCII_LIMIT ? PyStr.asciiStr(c) : new PyStr(String.fromCharCode(c));
    }
    return PyStr.of(PyStr.ofCp(this.cps()[index] as number));
  }

  /**
   * The str of the `count` characters from index `from`: both must be in range.
   *
   * @see sanskrit/PyStr.java:275-284 at b066ee08c
   */
  substring(from: number, count: number): PyStr {
    if (count === 0) return PyStr.EMPTY;
    if (from === 0 && count === this.length()) return this;
    if (this.isBmp()) return PyStr.of(this.s.substring(from, from + count));
    return PyStr.of(PyStr.fromCps(this.cps(), from, count));
  }

  /**
   * Offset in units of the code point with the given index (the length of the
   * str is allowed).
   *
   * @see sanskrit/PyStr.java:286-289 at b066ee08c
   */
  offset(cpIndex: number): number {
    return this.isBmp() ? cpIndex : PyStr.offsetOf(this.s, cpIndex);
  }

  /**
   * Index in code points of a unit offset.
   *
   * @see sanskrit/PyStr.java:291-294 at b066ee08c
   */
  cpIndexOf(charOffset: number): number {
    return this.isBmp() ? charOffset : PyStr.cpCount(this.s.substring(0, charOffset));
  }

  /**
   * `self[idx]`: idx is an int or a slice.
   *
   * @see sanskrit/PyStr.java:296-310 at b066ee08c
   */
  getitem(idx: unknown): PyStr {
    const len = this.length();
    if (idx instanceof PySlice) {
      const r: SliceRange = [0, 0, 0];
      PyOps.sliceRange(idx, len, r);
      if (r[2] === 1) return this.substring(r[0], r[1]);
      const sb: string[] = [];
      for (let k = 0, p = r[0]; k < r[1]; k++, p += r[2]) PyStr.appendCp(sb, this.cpAt(p));
      return PyStr.of(sb.join(''));
    }
    return this.charAt(PyOps.normIndex(PyOps.asIndex(idx), len, 'string'));
  }

  /** @see sanskrit/PyStr.java:312-315 at b066ee08c */
  toString(): string {
    return this.s;
  }

  /**
   * Two strs are equal if their characters are: the same rule as for a string.
   *
   * @see sanskrit/PyStr.java:317-321 at b066ee08c
   */
  equals(o: unknown): boolean {
    return o instanceof PyStr && this.s === o.s;
  }

  /** @see sanskrit/PyStr.java:323-326 at b066ee08c */
  hashCode(): number {
    return javaStringHashCode(this.s);
  }
}
