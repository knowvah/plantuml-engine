/**
 * The method table of `str` (`Methods.strMethods()`), split from `Methods.ts`
 * (D1, D4) at upstream statement boundaries: one helper per run of
 * `def(...)` statements. The bodies see the receiver as `a[0]` and the other
 * arguments as strings (`forStr` wraps them, Methods-table.ts).
 *
 * @see sanskrit/Methods.java:492-690 at b066ee08c
 */
import type { Builtin } from './Builtin.js';
import { Fmt } from './Fmt.js';
import { lowerAt, isCased, isUpperCase, isLowerCase, titleOf } from './Methods-case.js';
import {
  affix,
  allChars,
  find,
  pad,
  replace,
  self,
  split,
  splitlines,
  strArg,
  stripWith,
  window,
} from './Methods-strutil.js';
import { PAD_MODE, STR_KIND } from './Methods-strmodes.js';
import { def, defKw } from './Methods-table.js';
import { Methods } from './Methods.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { Types } from './Types.js';
import { STRING_TOO_LARGE } from './limit-messages.js';

/**
 * `Methods.strMethods()`: the table before `forStr` wraps it.
 *
 * @see sanskrit/Methods.java:492-690 at b066ee08c
 */
export function strMethods(): Map<string, Builtin> {
  const t = new Map<string, Builtin>();
  strCase(t);
  strPartition(t);
  strSplit(t);
  strSearch(t);
  strTests(t);
  strLayout(t);
  return t;
}

/** The lower case of a whole str, character by character (Methods.java:498-507). */
function lowerAll(s: string): string {
  const sb: string[] = [];
  for (let i = 0; i < s.length; i += PyStr.cpSize(PyStr.cpAt(s, i))) sb.push(lowerAt(s, i));
  return sb.join('');
}

/** `str.title` (Methods.java:508-523). */
function titleAll(s: string): string {
  const sb: string[] = [];
  let prev = false;
  for (let i = 0; i < s.length;) {
    const cp = PyStr.cpAt(s, i);
    sb.push(prev ? lowerAt(s, i) : titleOf(cp));
    prev = isCased(cp);
    i += PyStr.cpSize(cp);
  }
  return sb.join('');
}

/** `str.capitalize` (Methods.java:524-536). */
function capitalizeAll(s: string): string {
  if (s.length === 0) return s;
  const first = PyStr.cpAt(s, 0);
  const sb: string[] = [titleOf(first)];
  for (let i = PyStr.cpSize(first); i < s.length; i += PyStr.cpSize(PyStr.cpAt(s, i))) sb.push(lowerAt(s, i));
  return sb.join('');
}

/** `str.swapcase` (Methods.java:537-552). */
function swapcaseAll(s: string): string {
  const sb: string[] = [];
  for (let i = 0; i < s.length;) {
    const cp = PyStr.cpAt(s, i);
    if (isUpperCase(cp)) sb.push(lowerAt(s, i));
    else if (isLowerCase(cp)) sb.push(PyStr.ofCp(cp).toUpperCase());
    else PyStr.appendCp(sb, cp);
    i += PyStr.cpSize(cp);
  }
  return sb.join('');
}

/** upper, lower, title, capitalize, swapcase (Methods.java:494-552). */
function strCase(t: Map<string, Builtin>): void {
  def(t, 'upper', (_in, a) => {
    Methods.need(a, 0, 0, 'upper');
    return self(a).s.toUpperCase();
  });
  def(t, 'lower', (_in, a) => {
    Methods.need(a, 0, 0, 'lower');
    return lowerAll(self(a).s);
  });
  def(t, 'title', (_in, a) => {
    Methods.need(a, 0, 0, 'title');
    return titleAll(self(a).s);
  });
  def(t, 'capitalize', (_in, a) => {
    Methods.need(a, 0, 0, 'capitalize');
    return capitalizeAll(self(a).s);
  });
  def(t, 'swapcase', (_in, a) => {
    Methods.need(a, 0, 0, 'swapcase');
    return swapcaseAll(self(a).s);
  });
}

/** partition, rpartition, removeprefix, removesuffix, strip, lstrip, rstrip (Methods.java:553-579). */
function strPartition(t: Map<string, Builtin>): void {
  for (const right of [false, true]) {
    const nm = right ? 'rpartition' : 'partition';
    def(t, nm, (_in, a) => {
      Methods.need(a, 1, 1, nm);
      const s = self(a).s;
      const sep = strArg(a, 1, nm);
      if (sep.length === 0) throw PyOps.err(Types.VALUE_ERROR, 'empty separator');
      const i = right ? s.lastIndexOf(sep) : s.indexOf(sep);
      if (i < 0) return new PyTuple(right ? ['', '', s] : [s, '', '']);
      return new PyTuple([s.substring(0, i), sep, s.substring(i + sep.length)]);
    });
  }
  def(t, 'removeprefix', (_in, a) => {
    Methods.need(a, 1, 1, 'removeprefix');
    const s = self(a).s;
    const p = strArg(a, 1, 'removeprefix');
    return s.startsWith(p) ? s.substring(p.length) : s;
  });
  def(t, 'removesuffix', (_in, a) => {
    Methods.need(a, 1, 1, 'removesuffix');
    const s = self(a).s;
    const p = strArg(a, 1, 'removesuffix');
    return p.length !== 0 && s.endsWith(p) ? s.substring(0, s.length - p.length) : s;
  });
  stripper(t, true, true, 'strip');
  stripper(t, true, false, 'lstrip');
  stripper(t, false, true, 'rstrip');
}

/** `strip(left, right, name)` registered under its name (Methods.java:199-205). */
function stripper(t: Map<string, Builtin>, left: boolean, right: boolean, name: string): void {
  def(t, name, (_in, a) => {
    Methods.need(a, 0, 1, name);
    const chars = a.length > 1 && a[1] !== PyNone.NONE ? strArg(a, 1, name) : undefined;
    return stripWith(self(a).s, chars, left, right);
  });
}

/** `split` and `rsplit`, positional and with keywords (Methods.java:580-597). */
function strSplit(t: Map<string, Builtin>): void {
  for (const right of [false, true]) {
    const nm = right ? 'rsplit' : 'split';
    defKw(
      t,
      nm,
      (_in, a) => {
        Methods.need(a, 0, 2, nm);
        return split(self(a).s, a.length > 1 ? a[1] : PyNone.NONE, a.length > 2 ? PyOps.asIndex(a[2]) : -1, right);
      },
      (_in, a, kw) => {
        Methods.noKw(kw, nm, 'sep', 'maxsplit');
        const sep = a.length > 1 ? a[1] : kw.has('sep') ? kw.get('sep') : PyNone.NONE;
        const max = a.length > 2 ? PyOps.asIndex(a[2]) : kw.has('maxsplit') ? PyOps.asIndex(kw.get('maxsplit')) : -1;
        return split(self(a).s, sep, max, right);
      },
    );
  }
}

/** `str.join` (Methods.java:598-614). */
function joinAll(a: readonly unknown[]): string {
  const sep = self(a).s;
  const items = PyOps.toArrayList(a[1]);
  const sb: string[] = [];
  let length = 0;
  for (let i = 0; i < items.length; i++) {
    const o = items[i];
    if (!PyStr.is(o)) {
      throw PyOps.err(Types.TYPE_ERROR, `sequence item ${i}: expected str instance, ${PyOps.typeName(o)} found`);
    }
    PyOps.checkString(length + sep.length + PyStr.text(o).length);
    if (i > 0) {
      sb.push(sep);
      length += sep.length;
    }
    sb.push(PyStr.text(o));
    length += PyStr.text(o).length;
  }
  return sb.join('');
}

/** `str.count` (Methods.java:633-648). */
function countAll(a: readonly unknown[]): number {
  const me = self(a);
  const sub = strArg(a, 1, 'count');
  const len = me.length();
  const w = window(a, 2, len);
  if (w[0] > len || w[1] < w[0]) return 0;
  const part = me.s.substring(me.offset(w[0]), me.offset(w[1]));
  if (sub.length === 0) return PyStr.cpCount(part) + 1;
  let n = 0;
  for (let i = part.indexOf(sub); i >= 0; i = part.indexOf(sub, i + sub.length)) n++;
  return n;
}

/** join, replace, find, rfind, index, rindex, count (Methods.java:598-648). */
function strSearch(t: Map<string, Builtin>): void {
  def(t, 'join', (_in, a) => {
    Methods.need(a, 1, 1, 'join');
    return joinAll(a);
  });
  def(t, 'replace', (_in, a) => {
    Methods.need(a, 2, 3, 'replace');
    return replace(
      self(a).s,
      strArg(a, 1, 'replace'),
      strArg(a, 2, 'replace'),
      a.length > 3 ? PyOps.asIndex(a[3]) : -1,
    );
  });
  for (const nm of ['find', 'rfind', 'index', 'rindex']) {
    const last = nm.startsWith('r');
    const raise = nm.endsWith('index');
    def(t, nm, (_in, a) => {
      Methods.need(a, 1, 3, nm);
      const me = self(a);
      const w = window(a, 2, me.length());
      const r = find(me, strArg(a, 1, nm), w[0], w[1], last);
      if (r < 0 && raise) throw PyOps.err(Types.VALUE_ERROR, 'substring not found');
      return r;
    });
  }
  def(t, 'count', (_in, a) => {
    Methods.need(a, 1, 3, 'count');
    return countAll(a);
  });
}

/** startswith, endswith, isdigit, isalpha, isalnum, isspace, isupper, islower (Methods.java:649-656). */
function strTests(t: Map<string, Builtin>): void {
  for (const [nm, prefix] of [
    ['startswith', true],
    ['endswith', false],
  ] as const) {
    def(t, nm, (_in, a) => {
      Methods.need(a, 1, 3, nm);
      return affix(a, prefix, nm);
    });
  }
  const kinds = [
    ['isdigit', STR_KIND.DIGIT],
    ['isalpha', STR_KIND.ALPHA],
    ['isalnum', STR_KIND.ALNUM],
    ['isspace', STR_KIND.SPACE],
    ['isupper', STR_KIND.UPPER],
    ['islower', STR_KIND.LOWER],
  ] as const;
  kinds.forEach(([nm, kind]) => {
    def(t, nm, (_in, a) => {
      Methods.need(a, 0, 0, nm);
      return allChars(self(a).s, kind);
    });
  });
}

/** `str.zfill` (Methods.java:660-680). */
function zfill(a: readonly unknown[]): string {
  const me = self(a);
  const s = me.s;
  const width = PyOps.asIndex(a[1]);
  const len = me.length();
  if (width <= len) return s;
  if (width > PyOps.MAX_STRING) throw PyOps.err(Types.MEMORY_ERROR, STRING_TOO_LARGE);
  const sign = s.length !== 0 && (s.charAt(0) === '+' || s.charAt(0) === '-') ? s.charAt(0) : '';
  return sign + '0'.repeat(width - len) + s.substring(sign.length);
}

/** The padding methods and the `mode` of `pad` each gives (Methods.java:657-659). */
const PAD_MODES: ReadonlyArray<readonly [name: string, mode: number]> = [
  ['ljust', PAD_MODE.LJUST],
  ['rjust', PAD_MODE.RJUST],
  ['center', PAD_MODE.CENTER],
];

/** ljust, rjust, center, zfill, splitlines, format (Methods.java:657-688). */
function strLayout(t: Map<string, Builtin>): void {
  PAD_MODES.forEach(([nm, mode]) => {
    def(t, nm, (_in, a) => {
      Methods.need(a, 1, 2, nm);
      const fill = a.length > 2 ? strArg(a, 2, nm) : ' ';
      return pad(self(a), PyOps.asIndex(a[1]), fill, mode);
    });
  });
  def(t, 'zfill', (_in, a) => {
    Methods.need(a, 1, 1, 'zfill');
    return zfill(a);
  });
  defKw(
    t,
    'splitlines',
    (_in, a) => splitlines(self(a).s, a.length > 1 && PyOps.isTrue(a[1])),
    (_in, a, kw) => {
      Methods.noKw(kw, 'splitlines', 'keepends');
      return splitlines(
        self(a).s,
        a.length > 1 ? PyOps.isTrue(a[1]) : kw.has('keepends') && PyOps.isTrue(kw.get('keepends')),
      );
    },
  );
  defKw(
    t,
    'format',
    (_in, a) => Fmt.strFormat(self(a).s, a, 1, undefined),
    (_in, a, kw) => Fmt.strFormat(self(a).s, a, 1, kw),
  );
}
