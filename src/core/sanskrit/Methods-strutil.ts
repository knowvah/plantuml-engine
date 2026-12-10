/**
 * The text helpers of the `str` methods: windows, search, strip, split, pad,
 * affixes, replace and splitlines. Split from `Methods.ts` (D1, D4).
 *
 * @see sanskrit/Methods.java:122-427,692-716 at b066ee08c
 */
import { Memory } from './Memory.js';
import { isDigit, isLetter, isLetterOrDigit, isLowerCase, isTitleCase, isUpperCase } from './Methods-case.js';
import { PAD_MODE, STR_KIND } from './Methods-strmodes.js';
import { PyList } from './PyList.js';
import type { PyError } from './PyError.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { Types } from './Types.js';
import { INT_MAX } from './int-bounds.js';
import { STRING_TOO_LARGE } from './limit-messages.js';

/**
 * The text of argument `i`, which must be a str.
 *
 * @see sanskrit/Methods.java:122-126 at b066ee08c
 */
export function strArg(a: readonly unknown[], i: number, method: string): string {
  const x = a[i];
  if (!PyStr.is(x)) throw PyOps.err(Types.TYPE_ERROR, `${method}() argument must be str, not ${PyOps.typeName(x)}`);
  return PyStr.text(x);
}

/**
 * The receiver of a method of str.
 *
 * @see sanskrit/Methods.java:76-79 at b066ee08c
 */
export function self(a: readonly unknown[]): PyStr {
  return PyStr.from(a[0]);
}

/**
 * The ranges of Python's whitespace, as the tests of `isSpace` list them
 * (Methods.java:129-131).
 */
const SPACE_RANGES: readonly (readonly [number, number])[] = [
  [32, 32],
  [9, 13],
  [28, 31],
  [0x85, 0x85],
  [0xa0, 0xa0],
  [0x1680, 0x1680],
  [0x2000, 0x200a],
  [0x2028, 0x2029],
  [0x202f, 0x202f],
  [0x205f, 0x205f],
  [0x3000, 0x3000],
];

/**
 * Python's whitespace.
 *
 * @see sanskrit/Methods.java:128-132 at b066ee08c
 */
export function isSpace(c: number): boolean {
  if (c >= 0 && c < ASCII_SPACE.length) return ASCII_SPACE[c] === true;
  return inSpaceRanges(c);
}

function inSpaceRanges(c: number): boolean {
  return SPACE_RANGES.some(([first, last]) => c >= first && c <= last);
}

/** `isSpace` of each code point below 128, computed from {@link SPACE_RANGES}. */
const ASCII_SPACE: readonly boolean[] = Array.from({ length: 128 }, (_, c) => inSpaceRanges(c));

/**
 * Argument `i` as an index, `dflt` when it is absent or None.
 *
 * @see sanskrit/Methods.java:136-140 at b066ee08c
 */
export function optIndex(a: readonly unknown[], i: number, dflt: number): number {
  if (i >= a.length || a[i] === PyNone.NONE) return dflt;
  return PyOps.asIndex(a[i]);
}

/**
 * Resolves optional start/end arguments in code points; returns `[start, end]`.
 *
 * @see sanskrit/Methods.java:142-153 at b066ee08c
 */
export function window(a: readonly unknown[], first: number, len: number): [number, number] {
  let start = optIndex(a, first, 0);
  let end = optIndex(a, first + 1, len);
  if (start < 0) start = Math.max(0, start + len);
  if (end < 0) end = Math.max(0, end + len);
  if (end > len) end = len;
  return [start, end];
}

/**
 * Index in code points of `sub` in `s[start:end]`, or -1.
 *
 * @see sanskrit/Methods.java:155-176 at b066ee08c
 */
export function find(self: PyStr, sub: string, start: number, end: number, last: boolean): number {
  const s = self.s;
  const len = self.length();
  if (start > len) return -1;
  if (end < start) return -1;
  const so = self.offset(start);
  const eo = self.offset(end);
  let r: number;
  if (last) {
    r = eo - sub.length < so ? -1 : s.lastIndexOf(sub, eo - sub.length);
    if (r < so) r = -1;
  } else {
    r = s.indexOf(sub, so);
    if (r >= 0 && r + sub.length > eo) r = -1;
  }
  return r < 0 ? -1 : self.cpIndexOf(r);
}

/**
 * True when the code point is stripped: whitespace for `chars` None, else a
 * member of `chars`.
 */
function stripped(chars: string | undefined, cp: number): boolean {
  return chars === undefined ? isSpace(cp) : PyStr.containsCp(chars, cp);
}

/**
 * @see sanskrit/Methods.java:178-197 at b066ee08c
 */
export function stripWith(s: string, chars: string | undefined, left: boolean, right: boolean): string {
  let start = 0;
  let end = s.length;
  if (left) {
    while (start < end) {
      const cp = PyStr.cpAt(s, start);
      if (!stripped(chars, cp)) break;
      start += PyStr.cpSize(cp);
    }
  }
  if (right) {
    while (end > start) {
      const cp = PyStr.cpBefore(s, end);
      if (!stripped(chars, cp)) break;
      end -= PyStr.cpSize(cp);
    }
  }
  return s.substring(start, end);
}

/** `split()` with no separator, from the left (Methods.java:212-229). */
function splitSpaceLeft(s: string, maxsplit: number): string[] {
  const n = s.length;
  const parts: string[] = [];
  let i = 0;
  for (;;) {
    while (i < n && isSpace(PyStr.cpAt(s, i))) i += PyStr.cpSize(PyStr.cpAt(s, i));
    if (i >= n) break;
    if (maxsplit >= 0 && parts.length >= maxsplit) {
      parts.push(s.substring(i));
      break;
    }
    let j = i;
    while (j < n && !isSpace(PyStr.cpAt(s, j))) j += PyStr.cpSize(PyStr.cpAt(s, j));
    parts.push(s.substring(i, j));
    Memory.checkParts(parts.length, s.length);
    i = j;
  }
  return parts;
}

/** `rsplit()` with no separator (Methods.java:231-251). */
function splitSpaceRight(s: string, maxsplit: number): string[] {
  let i = s.length;
  const rev: string[] = [];
  for (;;) {
    while (i > 0 && isSpace(PyStr.cpBefore(s, i))) i -= PyStr.cpSize(PyStr.cpBefore(s, i));
    if (i <= 0) break;
    if (maxsplit >= 0 && rev.length >= maxsplit) {
      rev.push(s.substring(0, i));
      break;
    }
    let j = i;
    while (j > 0 && !isSpace(PyStr.cpBefore(s, j))) j -= PyStr.cpSize(PyStr.cpBefore(s, j));
    rev.push(s.substring(j, i));
    Memory.checkParts(rev.length, s.length);
    i = j;
  }
  return rev.reverse();
}

/** `split(sep)` from the left (Methods.java:260-273). */
function splitSepLeft(out: PyList, s: string, sep: string, maxsplit: number): void {
  let i = 0;
  let count = 0;
  for (;;) {
    const j = maxsplit >= 0 && count >= maxsplit ? -1 : s.indexOf(sep, i);
    if (j < 0) {
      out.items.push(s.substring(i));
      break;
    }
    out.items.push(s.substring(i, j));
    Memory.checkParts(out.items.length, s.length);
    i = j + sep.length;
    count++;
  }
}

/** The index of the last `sep` in `s[:end]`, or -1 once `count` reached `maxsplit` (Methods.java:279). */
function lastSep(s: string, sep: string, end: number, maxsplit: number, count: number): number {
  if (maxsplit >= 0 && count >= maxsplit) return -1;
  const from = end - sep.length;
  if (from < 0) return -1;
  return s.lastIndexOf(sep, from);
}

/** `rsplit(sep)` (Methods.java:274-291). */
function splitSepRight(out: PyList, s: string, sep: string, maxsplit: number): void {
  const rev: unknown[] = [];
  let end = s.length;
  let count = 0;
  for (;;) {
    const j = lastSep(s, sep, end, maxsplit, count);
    if (j < 0) {
      rev.push(s.substring(0, end));
      break;
    }
    rev.push(s.substring(j + sep.length, end));
    Memory.checkParts(rev.length, s.length);
    end = j;
    count++;
  }
  for (let k = rev.length - 1; k >= 0; k--) out.items.push(rev[k]);
}

/**
 * `split` and `rsplit`: `sepArg` is None for runs of whitespace.
 *
 * @see sanskrit/Methods.java:207-293 at b066ee08c
 */
export function split(s: string, sepArg: unknown, maxsplit: number, fromRight: boolean): PyList {
  const out = new PyList();
  if (sepArg === PyNone.NONE) {
    const parts = fromRight ? splitSpaceRight(s, maxsplit) : splitSpaceLeft(s, maxsplit);
    for (const part of parts) out.items.push(part);
    return out;
  }
  if (typeof sepArg !== 'string')
    throw PyOps.err(Types.TYPE_ERROR, `must be str or None, not ${PyOps.typeName(sepArg)}`);
  if (sepArg.length === 0) throw PyOps.err(Types.VALUE_ERROR, 'empty separator');
  if (!fromRight) splitSepLeft(out, s, sepArg, maxsplit);
  else splitSepRight(out, s, sepArg, maxsplit);
  return out;
}

/**
 * `ljust`, `rjust` and `center`, by {@link PAD_MODE}.
 *
 * @see sanskrit/Methods.java:295-313 at b066ee08c
 */
export function pad(self: PyStr, width: number, fill: string, mode: number): string {
  const s = self.s;
  const len = self.length();
  if (width <= len) return s;
  if (PyStr.cpCount(fill) !== 1)
    throw PyOps.err(Types.TYPE_ERROR, 'The fill character must be exactly one character long');
  if (width > PyOps.MAX_STRING) throw PyOps.err(Types.MEMORY_ERROR, STRING_TOO_LARGE);
  const marg = width - len;
  // Java `marg / 2 + (marg & width & 1)`: both are non-negative ints
  const left = mode === PAD_MODE.LJUST ? 0 : mode === PAD_MODE.RJUST ? marg : Math.trunc(marg / 2) + (marg & width & 1);
  return fill.repeat(left) + s + fill.repeat(marg - left);
}

/** True when a code point satisfies the `kind` of `allChars` (Methods.java:333-362); the cased kinds are separate. */
function charOk(kind: number, cp: number): boolean {
  switch (kind) {
    case STR_KIND.DIGIT:
      return isDigit(cp) || (cp >= 0xb2 && cp <= 0xb3) || cp === 0xb9;
    case STR_KIND.ALPHA:
      return isLetter(cp);
    case STR_KIND.ALNUM:
      return isLetterOrDigit(cp);
    default:
      return isSpace(cp);
  }
}

/**
 * `isupper` (`STR_KIND.UPPER`) and `islower` (`STR_KIND.LOWER`): no character of the other case,
 * and at least one of this one (Methods.java:350-361).
 */
function allCased(s: string, kind: number): boolean {
  const upper = kind === STR_KIND.UPPER;
  let cased = false;
  for (let i = 0; i < s.length;) {
    const cp = PyStr.cpAt(s, i);
    i += PyStr.cpSize(cp);
    if ((upper ? isLowerCase(cp) : isUpperCase(cp)) || isTitleCase(cp)) return false;
    if (upper ? isUpperCase(cp) : isLowerCase(cp)) cased = true;
  }
  return cased;
}

/**
 * `isdigit` (0), `isalpha` (1), `isalnum` (2), `isspace` (3), `isupper` (4)
 * and `islower` (5): false for an empty str.
 *
 * @see sanskrit/Methods.java:323-366 at b066ee08c
 */
export function allChars(s: string, kind: number): boolean {
  if (s.length === 0) return false;
  if (kind >= STR_KIND.UPPER) return allCased(s, kind);
  for (let i = 0; i < s.length;) {
    const cp = PyStr.cpAt(s, i);
    i += PyStr.cpSize(cp);
    if (!charOk(kind, cp)) return false;
  }
  return true;
}

/** `startswith`/`endswith` of `sub` against one affix (Methods.java:378,384). */
function hasAffix(sub: string, x: string, prefix: boolean): boolean {
  return prefix ? sub.startsWith(x) : sub.endsWith(x);
}

/** The TypeError of an affix that is not a str (Methods.java:382,389). */
function badAffix(name: string, o: unknown): PyError {
  return PyOps.err(Types.TYPE_ERROR, `${name} first arg must be str or a tuple of str, not ${PyOps.typeName(o)}`);
}

/**
 * `startswith` and `endswith`; the argument count was checked by the caller.
 *
 * @see sanskrit/Methods.java:368-390 at b066ee08c
 */
export function affix(a: readonly unknown[], prefix: boolean, name: string): boolean {
  const me = self(a);
  const len = me.length();
  const w = window(a, 2, len);
  if (w[0] > len) return false;
  const sub = me.s.substring(me.offset(w[0]), me.offset(Math.max(w[0], w[1])));
  const p = a[1];
  if (typeof p === 'string') return hasAffix(sub, p, prefix);
  if (!(p instanceof PyTuple)) throw badAffix(name, p);
  for (const o of p.items) {
    if (!PyStr.is(o)) throw badAffix(name, o);
    if (hasAffix(sub, PyStr.text(o), prefix)) return true;
  }
  return false;
}

/** The number of replacements `replace` makes (Methods.java:396-402). */
function replacements(s: string, old: string, count: number): number {
  if (old.length === 0) return Math.min(count, PyStr.cpCount(s) + 1);
  let n = 0;
  for (let i = s.indexOf(old); i >= 0 && n < count; i = s.indexOf(old, i + old.length)) n++;
  return n;
}

/**
 * `replace`.
 *
 * @see sanskrit/Methods.java:392-427 at b066ee08c
 */
export function replace(s: string, old: string, rep: string, count: number): string {
  // the number of replacements, then the length of the result: it is refused before it is built
  let n = replacements(s, old, count < 0 ? INT_MAX : count);
  if (n === 0) return s;
  PyOps.checkString(s.length + n * (rep.length - old.length));
  const sb: string[] = [];
  let i = 0;
  if (old.length === 0) {
    // rep goes before each character, and after the last one
    for (; n > 0; n--) {
      sb.push(rep);
      if (i >= s.length) break;
      const size = PyStr.cpSize(PyStr.cpAt(s, i));
      sb.push(s.substring(i, i + size));
      i += size;
    }
  } else {
    for (; n > 0; n--) {
      const j = s.indexOf(old, i);
      sb.push(s.substring(i, j), rep);
      i = j + old.length;
    }
  }
  sb.push(s.substring(i));
  return sb.join('');
}

/** True for a char that ends a line in `splitlines` (Methods.java:699-700). */
function isLineBreak(c: number): boolean {
  return (
    c === 0x0a ||
    c === 0x0d ||
    c === 0x0b ||
    c === 0x0c ||
    (c >= 0x1c && c <= 0x1e) ||
    c === 0x85 ||
    c === 0x2028 ||
    c === 0x2029
  );
}

/**
 * @see sanskrit/Methods.java:692-716 at b066ee08c
 */
export function splitlines(s: string, keep: boolean): PyList {
  const out = new PyList();
  const n = s.length;
  let start = 0;
  let i = 0;
  while (i < n) {
    const c = s.charCodeAt(i);
    if (!isLineBreak(c)) {
      i++;
      continue;
    }
    const end = i;
    i++;
    if (c === 0x0d && i < n && s.charCodeAt(i) === 0x0a) i++;
    out.items.push(s.substring(start, keep ? i : end));
    Memory.checkParts(out.items.length, n);
    start = i;
  }
  if (start < n) out.items.push(s.substring(start));
  return out;
}
