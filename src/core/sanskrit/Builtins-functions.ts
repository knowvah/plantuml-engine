/**
 * The table of the builtin functions (`Builtins.FUNCTIONS`, filled by the
 * second half of `Builtins.init()`). Split from `Builtins.ts` (D1, D4) into one
 * helper per run of `fn(...)` statements.
 *
 * @see sanskrit/Builtins.java:472-698,700-711 at b066ee08c
 */
import { Builtin, type BuiltinFn, type KwOnlyFn } from './Builtin.js';
import { attrName, attrOrNull, isInstance, isSubclass } from './Builtins-attr.js';
import { count, noKw } from './Builtins-convert.js';
import { anyAll, enumerate, filter, map, minmax, reversed, sorted, sum, zip } from './Builtins-iter.js';
import { divmod, pow, radix, round } from './Builtins-numeric.js';
import { Fmt } from './Fmt.js';
import { MAX_CODE_POINT } from './int-bounds.js';
import type { Interp } from './Interp.js';
import { isCallable } from './Interp-callable.js';
import { Memory } from './Memory.js';
import { PyFloat } from './PyFloat.js';
import { PyInt } from './PyInt.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import { Types } from './Types.js';

/**
 * The builtin functions, in the order `Builtins.init` registers them.
 *
 * @see sanskrit/Builtins.java:472-698 at b066ee08c
 */
export function functions(): Builtin[] {
  const t: Builtin[] = [];
  fnOutput(t);
  fnAggregate(t);
  fnSequence(t);
  fnLogic(t);
  fnAttributes(t);
  fnNumeric(t);
  fnText(t);
  return t;
}

/** @see sanskrit/Builtins.java:83-85 at b066ee08c */
function fn(t: Builtin[], name: string, f: BuiltinFn): void {
  t.push(new Builtin(name, f));
}

/** @see sanskrit/Builtins.java:87-89 at b066ee08c */
function fnKw(t: Builtin[], name: string, f: BuiltinFn, k: KwOnlyFn): void {
  t.push(new Builtin(name, f, k));
}

/** The keyword argument `name`, None when absent. */
function kwOrNone(kw: ReadonlyMap<string, unknown>, name: string): unknown {
  return kw.has(name) ? kw.get(name) : PyNone.NONE;
}

/**
 * `print`'s output: the str of each argument joined by `sep`, then `end`.
 *
 * @see sanskrit/Builtins.java:700-711 at b066ee08c
 */
function printTo(interp: Interp, a: readonly unknown[], sep: string, end: string): void {
  let sb = '';
  for (let i = 0; i < a.length; i++) {
    if (i > 0) sb += sep;
    sb += PyOps.str(a[i]);
    PyOps.checkString(sb.length);
  }
  sb += end;
  interp.work(sb.length);
  interp.write(sb);
}

/** The text `print` takes for `sep` or `end`: the default for None (Builtins.java:477-484). */
function printText(kw: ReadonlyMap<string, unknown>, name: string, dflt: string): string {
  const v = kwOrNone(kw, name);
  if (v !== PyNone.NONE && !PyStr.is(v)) {
    throw PyOps.err(Types.TYPE_ERROR, `${name} must be None or a string, not ${PyOps.typeName(v)}`);
  }
  return v === PyNone.NONE ? dflt : PyStr.text(v);
}

/** print, len, repr, format (Builtins.java:472-501). */
function fnOutput(t: Builtin[]): void {
  fnKw(
    t,
    'print',
    (interp, a) => {
      printTo(interp, a, ' ', '\n');
      return PyNone.NONE;
    },
    (interp, a, kw) => {
      noKw('print', kw, 'sep', 'end', 'flush');
      const sep = printText(kw, 'sep', ' ');
      const end = printText(kw, 'end', '\n');
      printTo(interp, a, sep, end);
      return PyNone.NONE;
    },
  );
  fn(t, 'len', (_in, a) => {
    count('len', a, 1, 1);
    return PyOps.len(a[0]);
  });
  fn(t, 'repr', (interp, a) => {
    count('repr', a, 1, 1);
    return interp.made(PyOps.repr(a[0]));
  });
  fn(t, 'format', (interp, a) => {
    count('format', a, 1, 2);
    if (a.length > 1 && !PyStr.is(a[1])) {
      throw PyOps.err(
        Types.TYPE_ERROR,
        `format() argument 2 must be str, not ${a[1] === PyNone.NONE ? 'None' : PyOps.typeName(a[1])}`,
      );
    }
    return interp.made(Fmt.format(a[0], a.length > 1 ? PyStr.text(a[1]) : ''));
  });
}

/** abs, min, max, sum (Builtins.java:502-514). */
function fnAggregate(t: Builtin[]): void {
  fn(t, 'abs', (_in, a) => {
    count('abs', a, 1, 1);
    const x = a[0];
    if (x instanceof PyFloat) return new PyFloat(Math.abs(x.v));
    if (PyOps.isIntLike(x)) return PyInt.abs(PyOps.asInt(x));
    throw PyOps.err(Types.TYPE_ERROR, `bad operand type for abs(): '${PyOps.typeName(x)}'`);
  });
  fnKw(
    t,
    'min',
    (interp, a) => minmax(interp, 'min', a, undefined, false),
    (interp, a, kw) => minmax(interp, 'min', a, kw, false),
  );
  fnKw(
    t,
    'max',
    (interp, a) => minmax(interp, 'max', a, undefined, true),
    (interp, a, kw) => minmax(interp, 'max', a, kw, true),
  );
  fnKw(
    t,
    'sum',
    (interp, a) => sum(interp, a, undefined),
    (interp, a, kw) => sum(interp, a, kw),
  );
}

/** sorted, reversed, enumerate, zip, map, filter (Builtins.java:515-603). */
function fnSequence(t: Builtin[]): void {
  fnKw(
    t,
    'sorted',
    (interp, a) => sorted(interp, a, undefined),
    (interp, a, kw) => sorted(interp, a, kw),
  );
  fn(t, 'reversed', (interp, a) => reversed(interp, a));
  fnKw(
    t,
    'enumerate',
    (interp, a) => {
      count('enumerate', a, 1, 2);
      return enumerate(interp, [a[0]], a.length > 1 ? PyOps.asIndex(a[1]) : 0);
    },
    (interp, a, kw) => {
      noKw('enumerate', kw, 'start');
      count('enumerate', a, 1, 2);
      const s = a.length > 1 ? a[1] : kw.has('start') ? kw.get('start') : 0;
      return enumerate(interp, [a[0]], PyOps.asIndex(s));
    },
  );
  fn(t, 'zip', (interp, a) => zip(interp, a));
  fn(t, 'map', (interp, a) => map(interp, a));
  fn(t, 'filter', (interp, a) => filter(interp, a));
}

/** any, all, isinstance, issubclass (Builtins.java:604-631). */
function fnLogic(t: Builtin[]): void {
  fn(t, 'any', (interp, a) => anyAll(interp, 'any', a, true));
  fn(t, 'all', (interp, a) => anyAll(interp, 'all', a, false));
  fn(t, 'isinstance', (_in, a) => {
    count('isinstance', a, 2, 2);
    return isInstance(a[0], a[1]);
  });
  fn(t, 'issubclass', (_in, a) => {
    count('issubclass', a, 2, 2);
    return isSubclass(a[0], a[1]);
  });
}

/** hasattr, getattr, setattr, delattr (Builtins.java:632-654). */
function fnAttributes(t: Builtin[]): void {
  fn(t, 'hasattr', (_in, a) => {
    count('hasattr', a, 2, 2);
    return attrOrNull(a[0], attrName(a[1])) !== undefined;
  });
  fn(t, 'getattr', (_in, a) => {
    count('getattr', a, 2, 3);
    const name = attrName(a[1]);
    if (a.length === 2) return PyOps.getattr(a[0], name);
    const v = attrOrNull(a[0], name);
    return v !== undefined ? v : a[2];
  });
  fn(t, 'setattr', (interp, a) => {
    count('setattr', a, 3, 3);
    interp.allocated(Memory.ATTR);
    PyOps.setattr(a[0], attrName(a[1]), a[2]);
    return PyNone.NONE;
  });
  fn(t, 'delattr', (_in, a) => {
    count('delattr', a, 2, 2);
    PyOps.delattr(a[0], attrName(a[1]));
    return PyNone.NONE;
  });
}

/** round, divmod, pow (Builtins.java:659-664). */
function fnNumeric(t: Builtin[]): void {
  fn(t, 'round', (_in, a) => round(a));
  fn(t, 'divmod', (_in, a) => {
    count('divmod', a, 2, 2);
    return divmod(a[0], a[1]);
  });
  fn(t, 'pow', (_in, a) => pow(a));
}

/** ord, chr, hex, oct, bin, callable (Builtins.java:665-697). */
function fnText(t: Builtin[]): void {
  fn(t, 'ord', (_in, a) => {
    count('ord', a, 1, 1);
    if (!PyStr.is(a[0])) {
      throw PyOps.err(Types.TYPE_ERROR, `ord() expected string of length 1, but ${PyOps.typeName(a[0])} found`);
    }
    const s = PyStr.from(a[0]);
    if (s.length() !== 1) {
      throw PyOps.err(Types.TYPE_ERROR, `ord() expected a character, but string of length ${s.length()} found`);
    }
    return PyStr.cpAt(s.s, 0);
  });
  fn(t, 'chr', (_in, a) => {
    count('chr', a, 1, 1);
    const v = PyOps.asIndex(a[0]);
    if (v < 0 || v > MAX_CODE_POINT) throw PyOps.err(Types.VALUE_ERROR, 'chr() arg not in range(0x110000)');
    return PyStr.ofCp(v);
  });
  for (const [name, base, prefix] of [
    ['hex', 16, '0x'],
    ['oct', 8, '0o'],
    ['bin', 2, '0b'],
  ] as const) {
    fn(t, name, (_in, a) => {
      count(name, a, 1, 1);
      return radix(a[0], base, prefix);
    });
  }
  fn(t, 'callable', (_in, a) => {
    count('callable', a, 1, 1);
    return isCallable(a[0]);
  });
}
