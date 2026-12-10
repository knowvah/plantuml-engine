/**
 * `PyOps` part 1 (T13a): truthiness, numbers, operators, equality, ordering
 * and `in`. The snippets of `PyOps.expected.ts` run on the interpreter with
 * a few host functions standing in for what T14/T15 port (`range`, `chr` and
 * the dict views); their expected `str` and type are upstream's. The rest are
 * direct calls, with values from the Java source and from upstream runs.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { newInterp } from '../../../helpers/sanskrit-fake-interp.js';
import { show } from '../../../helpers/sanskrit-show.js';
import { Builtin } from '../../../../src/core/sanskrit/Builtin.js';
import { Fmt } from '../../../../src/core/sanskrit/Fmt.js';
import type { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { Op } from '../../../../src/core/sanskrit/Op.js';
import { PyDict } from '../../../../src/core/sanskrit/PyDict.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyFloat } from '../../../../src/core/sanskrit/PyFloat.js';
import { PyInstance } from '../../../../src/core/sanskrit/PyInstance.js';
import { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { PyNone } from '../../../../src/core/sanskrit/PyNone.js';
import { PyNotImplemented } from '../../../../src/core/sanskrit/PyNotImplemented.js';
import { PyOps } from '../../../../src/core/sanskrit/PyOps.js';
import { PyRange } from '../../../../src/core/sanskrit/PyRange.js';
import { PySet } from '../../../../src/core/sanskrit/PySet.js';
import { PyStr } from '../../../../src/core/sanskrit/PyStr.js';
import { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';
import { PyType } from '../../../../src/core/sanskrit/PyType.js';
import { PyView } from '../../../../src/core/sanskrit/PyView.js';
import { Types } from '../../../../src/core/sanskrit/Types.js';
import { OPS_CASES } from './PyOps.expected.js';

afterEach(() => {
  vi.restoreAllMocks();
});

/** The cases whose snippet needs what T13b ports (`toArrayList`: an in-place list operator). */
const NEEDS_T13B = new Set([
  'inplace-list+',
  'inplace-list+tuple',
  'inplace-list-str',
  'inplace-list-alias',
  'inplace-list-bad',
]);

const view =
  (kind: number) =>
  (_in: Interp, a: unknown[]): unknown =>
    new PyView(a[0] as PyDict, kind);

/** The host functions the snippets use in place of `range`, `chr` and the dict methods. */
const HOST: Record<string, unknown> = {
  range: new Builtin('range', (_in, a) => {
    const n = a as number[];
    return n.length === 1 ? new PyRange(0, n[0] as number, 1) : new PyRange(n[0] as number, n[1] as number, n[2] ?? 1);
  }),
  chr: new Builtin('chr', (_in, a) => PyStr.ofCp(a[0] as number)),
  keys: new Builtin('keys', view(PyView.KEYS)),
  values: new Builtin('values', view(PyView.VALUES)),
  items: new Builtin('items', view(PyView.ITEMS)),
};

/** `R`'s `str` and type, or `ERR <type>: <text>`, as `ExprDriver` prints them. */
function resultOf(source: string): string {
  const interp = newInterp(() => {}, HOST);
  try {
    interp.run(source, 'case');
  } catch (e) {
    if (e instanceof PyError) return `ERR ${e.typeName()}: ${String(e.exc.args[0])}`;
    throw e;
  }
  const r = interp.globals.get('R');
  return `${show(r)}\t<class '${PyOps.typeName(r)}'>`;
}

describe('operators, comparison and in (upstream Interp is the oracle)', () => {
  it.each(OPS_CASES.filter((c) => !NEEDS_T13B.has(c.name)).map((c) => [c.name, c] as const))('%s', (_name, c) => {
    expect(resultOf(c.tsSource)).toBe(c.result);
  });
});

function call<T>(fn: () => T): T | PyError {
  try {
    return fn();
  } catch (e) {
    if (e instanceof PyError) return e;
    throw e;
  }
}

const messageOf = (e: unknown): unknown => (e as PyError).exc.args[0];

describe('the int/float/bool results are of the right kind', () => {
  it('1 + 2.5 is the float 3.5 and True + True is the int 2', () => {
    expect(PyOps.binary(Op.BIN_ADD, 1, new PyFloat(2.5))).toEqual(new PyFloat(3.5));
    expect(PyOps.binary(Op.BIN_ADD, true, true)).toBe(2);
    expect(PyOps.binary(Op.BIN_ADD, new PyFloat(0.5), new PyFloat(0.25))).toEqual(new PyFloat(0.75));
  });

  it('a float result of -0.0 keeps its sign (Java -0.0 does)', () => {
    const r = PyOps.binary(Op.BIN_MUL, new PyFloat(-1), new PyFloat(0)) as PyFloat;
    expect(Object.is(r.v, -0)).toBe(true);
    expect(Object.is((PyOps.negate(new PyFloat(0)) as PyFloat).v, -0)).toBe(true);
  });

  it('floatMod and floatFloorDiv take the sign of the divisor, zero included', () => {
    expect(Object.is(PyOps.floatMod(-4, 2), 0)).toBe(true);
    expect(Object.is(PyOps.floatMod(4, -2), -0)).toBe(true);
    expect(PyOps.floatMod(-5.5, 2)).toBe(0.5);
    expect(PyOps.floatMod(5.5, -2)).toBe(-0.5);
    expect(PyOps.floatFloorDiv(-5.5, 2)).toBe(-3);
    expect(Object.is(PyOps.floatFloorDiv(0, -2), -0)).toBe(true);
    expect(Object.is(PyOps.floatFloorDiv(-0, 2), -0)).toBe(true);
    expect(PyOps.floatFloorDiv(7, 2)).toBe(3);
  });

  it('the sign of a NaN divisor is the one its bits carry (Math.copySign)', () => {
    expect(Object.is(PyOps.floatMod(Number.NaN, 2), Number.NaN)).toBe(true);
    expect(PyOps.floatFloorDiv(1, Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('cPow and floatPow follow C99: 1 ** y, x ** 0 and (-1) ** inf are 1', () => {
    const inf = Number.POSITIVE_INFINITY;
    expect([PyOps.cPow(1, Number.NaN), PyOps.cPow(Number.NaN, 0), PyOps.cPow(-1, inf), PyOps.cPow(-1, -inf)]).toEqual([
      1, 1, 1, 1,
    ]);
    expect(PyOps.cPow(2, 10)).toBe(1024);
    expect(PyOps.cPow(Number.NaN, 2)).toBeNaN();
    expect([PyOps.floatPow(1, Number.NaN), PyOps.floatPow(5, 0), PyOps.floatPow(-1, inf)]).toEqual([1, 1, 1]);
    expect(PyOps.floatPow(Number.NaN, 2)).toBeNaN();
    expect(PyOps.floatPow(2, Number.NaN)).toBeNaN();
    expect(PyOps.floatPow(2, inf)).toBe(inf);
    expect(PyOps.floatPow(-8, 3)).toBe(-512);
    expect(PyOps.floatPow(-8, inf)).toBe(inf);
    expect(messageOf(call(() => PyOps.floatPow(-8, 0.5)))).toBe(
      'negative number cannot be raised to a fractional power',
    );
  });
});

describe('truthiness', () => {
  it.each([
    [true, true],
    [false, false],
    [0, false],
    [-3, true],
    [PyNone.NONE, false],
    ['', false],
    [PyStr.of(''), false],
    [PyStr.of('a'), true],
    [new PyFloat(0), false],
    [new PyFloat(-0), false],
    [new PyFloat(Number.NaN), true],
    [new PyFloat(0.5), true],
    [new PyList([]), false],
    [new PyList([0]), true],
    [PyTuple.EMPTY, false],
    [new PyTuple([0]), true],
    [new PyDict(), false],
    [new PySet(), false],
    [new PyRange(0, 0, 1), false],
    [new PyRange(0, 2, 1), true],
    [new PyView(new PyDict(), PyView.KEYS), false],
    [PyNotImplemented.INSTANCE, true],
    [Types.INT, true],
  ])('isTrue(%o) is %s', (v, expected) => {
    expect(PyOps.isTrue(v)).toBe(expected);
  });

  it('a non-empty dict, set and view are true', () => {
    const d = new PyDict();
    d.put(1, 2);
    const s = new PySet();
    s.add(1);
    expect([PyOps.isTrue(d), PyOps.isTrue(s), PyOps.isTrue(new PyView(d, PyView.VALUES))]).toEqual([true, true, true]);
  });
});

describe('limits, sizes and index arguments', () => {
  it('checkList and checkString raise MemoryError past the limits, and only past them', () => {
    expect([PyOps.MAX_LIST, PyOps.MAX_STRING]).toEqual([16777216, 67108864]);
    PyOps.checkList(PyOps.MAX_LIST);
    PyOps.checkString(PyOps.MAX_STRING);
    expect(messageOf(call(() => PyOps.checkList(PyOps.MAX_LIST + 1)))).toBe('list too large');
    expect(messageOf(call(() => PyOps.checkString(PyOps.MAX_STRING + 1)))).toBe('string too large');
  });

  it('size counts the characters of a str and the items of a container, 0 for the rest', () => {
    const d = new PyDict();
    d.put(1, 1);
    const s = new PySet();
    s.add(1);
    s.add(2);
    expect([
      PyOps.size('abc'),
      PyOps.size(PyStr.of('ab')),
      PyOps.size(new PyList([1])),
      PyOps.size(new PyTuple([1, 2, 3])),
      PyOps.size(d),
      PyOps.size(s),
      PyOps.size(5),
      PyOps.size(PyNone.NONE),
    ]).toEqual([3, 2, 1, 3, 1, 2, 0, 0]);
  });

  it('asInt, asDouble and asIndex accept an int or a bool, and say what they got otherwise', () => {
    expect([PyOps.asInt(4), PyOps.asInt(true), PyOps.asInt(false)]).toEqual([4, 1, 0]);
    expect([PyOps.asDouble(new PyFloat(1.5)), PyOps.asDouble(2), PyOps.asDouble(true), PyOps.asDouble(false)]).toEqual([
      1.5, 2, 1, 0,
    ]);
    expect([PyOps.asIndex(4), PyOps.asIndex(true), PyOps.asIndex(false)]).toEqual([4, 1, 0]);
    expect(messageOf(call(() => PyOps.asInt(new PyFloat(1))))).toBe("an integer is required, not 'float'");
    expect(messageOf(call(() => PyOps.asDouble('a')))).toBe('must be real number, not str');
    expect(messageOf(call(() => PyOps.asIndex(PyNone.NONE)))).toBe('indices must be integers or slices, not NoneType');
  });

  it('isIntLike and isNum', () => {
    expect([1, true, new PyFloat(1), 'a'].map((v) => PyOps.isIntLike(v))).toEqual([true, true, false, false]);
    expect([1, true, new PyFloat(1), 'a'].map((v) => PyOps.isNum(v))).toEqual([true, true, true, false]);
  });
});

describe('operators on str and containers', () => {
  it('a bare string stays bare and a PyStr stays a PyStr (PyStr.like)', () => {
    expect(PyOps.binary(Op.BIN_ADD, 'a', 'b')).toBe('ab');
    expect(PyOps.binary(Op.BIN_ADD, PyStr.of('a'), 'b')).toEqual(PyStr.of('ab'));
    expect(PyOps.binary(Op.BIN_ADD, 'a', PyStr.of('b'))).toEqual(PyStr.of('ab'));
    expect(PyOps.binary(Op.BIN_MUL, 'ab', 2)).toBe('abab');
    expect(PyOps.binary(Op.BIN_MUL, 2, PyStr.of('ab'))).toEqual(PyStr.of('abab'));
    expect(PyOps.binary(Op.BIN_MUL, PyStr.of('ab'), 0)).toEqual(PyStr.of(''));
  });

  it('str % arg is Fmt.percent of the text and the argument (T16 ports it)', () => {
    const spy = vi.spyOn(Fmt, 'percent').mockReturnValue('formatted');
    expect(PyOps.binary(Op.BIN_MOD, PyStr.of('a%s'), 5)).toEqual(PyStr.of('formatted'));
    expect(PyOps.binary(Op.BIN_MOD, 'a%s', 5)).toBe('formatted');
    expect(spy.mock.calls).toEqual([
      ['a%s', 5],
      ['a%s', 5],
    ]);
  });

  it('refuses a str, list or tuple above the limits with MemoryError', () => {
    const real = PyOps.MAX_STRING;
    const realList = PyOps.MAX_LIST;
    Object.defineProperty(PyOps, 'MAX_STRING', { value: 5, configurable: true });
    Object.defineProperty(PyOps, 'MAX_LIST', { value: 3, configurable: true });
    try {
      expect(messageOf(call(() => PyOps.binary(Op.BIN_ADD, 'abc', 'def')))).toBe('string too large');
      expect(messageOf(call(() => PyOps.binary(Op.BIN_MUL, 'abc', 2)))).toBe('string too large');
      expect(messageOf(call(() => PyOps.binary(Op.BIN_ADD, new PyList([1, 2]), new PyList([3, 4]))))).toBe(
        'list too large',
      );
      expect(messageOf(call(() => PyOps.binary(Op.BIN_MUL, new PyList([1, 2]), 2)))).toBe('list too large');
      expect(messageOf(call(() => PyOps.binary(Op.BIN_ADD, new PyTuple([1, 2]), new PyTuple([3, 4]))))).toBe(
        'tuple too large',
      );
      expect(messageOf(call(() => PyOps.binary(Op.BIN_MUL, new PyTuple([1, 2]), 2)))).toBe('tuple too large');
      const l = new PyList([1, 2]);
      expect(messageOf(call(() => PyOps.inplace(Op.BIN_MUL, l, 2)))).toBe('list too large');
      expect(l.items).toEqual([1, 2]);
    } finally {
      Object.defineProperty(PyOps, 'MAX_STRING', { value: real, configurable: true });
      Object.defineProperty(PyOps, 'MAX_LIST', { value: realList, configurable: true });
    }
  });

  it('a list or a tuple repeated by a bool is repeated by 0 or 1', () => {
    expect((PyOps.binary(Op.BIN_MUL, new PyList([1]), true) as PyList).items).toEqual([1]);
    expect((PyOps.binary(Op.BIN_MUL, true, new PyTuple([1, 2])) as PyTuple).items).toEqual([1, 2]);
    expect(PyOps.binary(Op.BIN_MUL, new PyTuple([1]), false)).toBe(PyTuple.EMPTY);
  });

  it('a list + list is a new list; the operands are untouched', () => {
    const a = new PyList([1]);
    const b = new PyList([2]);
    const r = PyOps.binary(Op.BIN_ADD, a, b) as PyList;
    expect([r.items, a.items, b.items, r === a]).toEqual([[1, 2], [1], [2], false]);
  });

  it('an in-place list * n changes the list and returns it; l *= 1 leaves it as it is', () => {
    const l = new PyList([1, 2]);
    expect(PyOps.inplace(Op.BIN_MUL, l, 2)).toBe(l);
    expect(l.items).toEqual([1, 2, 1, 2]);
    PyOps.inplace(Op.BIN_MUL, l, true);
    expect(l.items).toEqual([1, 2, 1, 2]);
  });

  it('sets: a | b is a new set; a |= b changes a and returns it', () => {
    const a = new PySet();
    a.add(1);
    const b = new PySet();
    b.add(2);
    expect((PyOps.binary(Op.BIN_OR, a, b) as PySet).items()).toEqual([1, 2]);
    expect(a.items()).toEqual([1]);
    expect(PyOps.inplace(Op.BIN_OR, a, b)).toBe(a);
    expect(a.items()).toEqual([1, 2]);
  });

  it('an unsupported pair names the operator and both types', () => {
    expect(messageOf(call(() => PyOps.binary(Op.BIN_POW, 'a', 1)))).toBe(
      "unsupported operand type(s) for ** or pow(): 'str' and 'int'",
    );
    expect(messageOf(call(() => PyOps.binary(Op.BIN_XOR, new PyFloat(1), 1)))).toBe(
      "unsupported operand type(s) for ^: 'float' and 'int'",
    );
  });
});

describe('equality', () => {
  it('eq is value equality across int, bool and float, and false across kinds', () => {
    expect([PyOps.eq(1, new PyFloat(1)), PyOps.eq(true, 1), PyOps.eq(new PyFloat(1), true), PyOps.eq(1, 2)]).toEqual([
      true,
      true,
      true,
      false,
    ]);
    expect([PyOps.eq('a', PyStr.of('a')), PyOps.eq(PyStr.of('a'), 'a'), PyOps.eq('a', 1), PyOps.eq(1, 'a')]).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it('a NaN is not equal to itself, but is its own item (is before ==)', () => {
    const nan = new PyFloat(Number.NaN);
    expect(PyOps.eq(nan, nan)).toBe(false);
    expect(PyOps.eqItem(nan, nan)).toBe(true);
    expect(PyOps.eqItem(nan, new PyFloat(Number.NaN))).toBe(false);
    expect(PyOps.eq(new PyFloat(1), new PyFloat(1))).toBe(true);
  });

  it('nested containers deeper than the limit raise RecursionError', () => {
    const nest = (n: number): PyList => {
      let l = new PyList([]);
      for (let i = 0; i < n; i++) l = new PyList([l]);
      return l;
    };
    expect(PyOps.eq(nest(150), nest(150))).toBe(true);
    const e = call(() => PyOps.eq(nest(250), nest(250))) as PyError;
    expect([e.exc.type, messageOf(e)]).toEqual([
      Types.RECURSION_ERROR,
      'maximum recursion depth exceeded in comparison',
    ]);
    const tuple = (n: number): PyTuple => (n === 0 ? PyTuple.EMPTY : new PyTuple([tuple(n - 1)]));
    expect(messageOf(call(() => PyOps.eq(tuple(250), tuple(250))))).toBe(
      'maximum recursion depth exceeded in comparison',
    );
    const dict = (n: number): PyDict => {
      const d = new PyDict();
      if (n > 0) d.put(1, dict(n - 1));
      return d;
    };
    expect(messageOf(call(() => PyOps.eq(dict(250), dict(250))))).toBe(
      'maximum recursion depth exceeded in comparison',
    );
    expect(messageOf(call(() => PyOps.compare(Op.CMP_LT, nest(250), nest(250))))).toBe(
      'maximum recursion depth exceeded in comparison',
    );
  });

  it('two lists of different sizes are different without looking at their items', () => {
    const boom = new PyList([]);
    vi.spyOn(PyType.prototype, 'isSubtypeOf');
    expect(PyOps.eq(new PyList([boom]), new PyList([]))).toBe(false);
  });

  it('a native instance compares through __eq__ of its class, both sides, else by identity', () => {
    const native = new PyType('date', Types.OBJECT, false);
    native.nativeClass = true;
    const a = new PyInstance(native);
    const b = new PyInstance(native);
    expect([PyOps.eq(a, a), PyOps.eq(a, b)]).toEqual([true, false]);
    const interp = newInterp();
    native.interp = interp;
    const answers: unknown[] = [PyNotImplemented.INSTANCE, true];
    const lookup = vi.spyOn(native, 'lookup').mockImplementation((n) => (n === '__eq__' ? 'fn' : undefined));
    const call2 = vi.spyOn(interp, 'call').mockImplementation(() => answers.shift());
    expect(PyOps.eq(a, b)).toBe(true);
    expect(call2.mock.calls).toEqual([
      ['fn', a, b],
      ['fn', b, a],
    ]);
    lookup.mockReturnValue(undefined);
    expect(PyOps.eq(a, b)).toBe(false);
    expect(PyOps.callNative(5, '__eq__', 1)).toBe(PyNotImplemented.INSTANCE);
    expect(PyOps.callNative(a, '__eq__', b)).toBe(PyNotImplemented.INSTANCE);
  });

  it('eq of a native instance whose __eq__ answers NotImplemented on both sides is False', () => {
    const native = new PyType('date', Types.OBJECT, false);
    native.nativeClass = true;
    native.interp = newInterp();
    const a = new PyInstance(native);
    vi.spyOn(native, 'lookup').mockReturnValue('fn');
    vi.spyOn(native.interp, 'call').mockReturnValue(PyNotImplemented.INSTANCE);
    expect(PyOps.eq(a, new PyInstance(native))).toBe(false);
    expect(PyOps.eq(a, 5)).toBe(false);
  });

  it('sameObject is identity, ints by value', () => {
    const l = new PyList();
    expect([PyOps.sameObject(l, l), PyOps.sameObject(l, new PyList()), PyOps.sameObject(5, 5)]).toEqual([
      true,
      false,
      true,
    ]);
    expect(PyOps.sameObject(new PyFloat(1), new PyFloat(1))).toBe(false);
    expect(PyOps.sameObject(PyNone.NONE, PyNone.NONE)).toBe(true);
  });
});

describe('ordering with classes of the program', () => {
  /** A class whose special methods are the host functions in `methods`, run by `interp`. */
  function userInstance(interp: Interp, methods: Record<string, Builtin>): PyInstance {
    const t = new PyType('Box', Types.OBJECT, false, {
      dict: new Map(Object.entries(methods)),
      qualname: 'Box',
      module: '__main__',
    });
    t.interp = interp;
    return new PyInstance(t);
  }

  it('a < b runs a.__lt__(b); if it is missing, the reflected b.__gt__(a)', () => {
    const interp = newInterp();
    const seen: string[] = [];
    const a = userInstance(interp, {
      __lt__: new Builtin('__lt__', () => (seen.push('lt'), PyNotImplemented.INSTANCE)),
    });
    const b = userInstance(interp, { __gt__: new Builtin('__gt__', () => (seen.push('gt'), true)) });
    expect(PyOps.compare(Op.CMP_LT, a, b)).toBe(true);
    expect(seen).toEqual(['lt', 'gt']);
  });

  it('the reflected operator of each ordering operator', () => {
    const interp = newInterp();
    const reflected = (op: number): string | undefined => {
      let name: string | undefined;
      const methods: Record<string, Builtin> = {};
      for (const m of ['__lt__', '__le__', '__gt__', '__ge__']) {
        methods[m] = new Builtin(m, () => ((name = m), true));
      }
      const b = userInstance(interp, methods);
      PyOps.compare(op, 5, b);
      return name;
    };
    expect([Op.CMP_LT, Op.CMP_LE, Op.CMP_GT, Op.CMP_GE].map(reflected)).toEqual([
      '__gt__',
      '__ge__',
      '__lt__',
      '__le__',
    ]);
  });

  it('with no method on either side it is the TypeError with the operator and the class names', () => {
    const interp = newInterp();
    const a = userInstance(interp, {});
    vi.spyOn(PyType.prototype, 'lookup').mockReturnValue(undefined);
    expect(messageOf(call(() => PyOps.compare(Op.CMP_LE, a, a)))).toBe(
      "'<=' not supported between instances of 'Box' and 'Box'",
    );
  });

  it('a user __lt__ answer is read with isTrue', () => {
    const interp = newInterp();
    const a = userInstance(interp, { __lt__: new Builtin('__lt__', () => PyNone.NONE) });
    expect(PyOps.compare(Op.CMP_LT, a, 1)).toBe(false);
  });

  it('order is three-way from "less than" only', () => {
    expect([PyOps.order(1, 2), PyOps.order(2, 1), PyOps.order(2, 2)]).toEqual([-1, 1, 0]);
    expect([PyOps.order('a', 'b'), PyOps.order(PyStr.of('b'), 'a'), PyOps.order('a', 'a')]).toEqual([-1, 1, 0]);
    expect([
      PyOps.order(new PyFloat(1.5), 2),
      PyOps.order(2, new PyFloat(1.5)),
      PyOps.order(new PyFloat(2), 2),
    ]).toEqual([-1, 1, 0]);
    expect(PyOps.order(new PyFloat(Number.NaN), 1)).toBe(0);
    expect(messageOf(call(() => PyOps.order(1, 'a')))).toBe("'<' not supported between instances of 'int' and 'str'");
  });

  it('compareStrings: by UTF-16 unit, by code point when a surrogate is involved', () => {
    expect(PyOps.compareStrings('a', 'b')).toBe(-1);
    expect(PyOps.compareStrings('b', 'a')).toBe(1);
    expect(PyOps.compareStrings('ab', 'a')).toBe(1);
    expect(PyOps.compareStrings('a', 'ab')).toBe(-1);
    expect(PyOps.compareStrings('', '')).toBe(0);
    // U+1F600 (units D83D DE00) sorts after U+FFFF as a code point, though D83D < FFFF as a unit
    expect(PyOps.compareStrings('\u{1f600}', '￿')).toBe(1);
    expect(PyOps.compareStrings('a\u{1f600}', 'a\u{1f600}b')).toBe(-1);
    expect(PyOps.compareStrings('a\u{1f600}b', 'a\u{1f600}')).toBe(1);
    expect(PyOps.compareStrings('a\u{1f600}', 'a\u{1f601}')).toBe(-1);
  });
});

describe('in', () => {
  it('a PyView of values or items is searched with ==, one of keys by key', () => {
    const d = new PyDict();
    d.put(1, new PyFloat(2));
    expect(PyOps.contains(new PyView(d, PyView.VALUES), 2)).toBe(true);
    expect(PyOps.contains(new PyView(d, PyView.KEYS), 1)).toBe(true);
    expect(PyOps.contains(new PyView(d, PyView.ITEMS), new PyTuple([1, 2]))).toBe(true);
    expect(PyOps.contains(new PyView(d, PyView.ITEMS), new PyTuple([1, 3]))).toBe(false);
  });

  it('a range is searched by arithmetic, not by walking it', () => {
    const r = new PyRange(0, 2147483647, 1);
    expect(PyOps.contains(r, 2147483646)).toBe(true);
    expect(PyOps.contains(new PyRange(10, 0, -3), 4)).toBe(true);
    expect(PyOps.contains(new PyRange(10, 0, -3), 5)).toBe(false);
  });
});
