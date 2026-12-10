/**
 * `PyOps` part 2 (T13b) on objects the programs cannot make before T15
 * (classes, bound methods, slices, iterators): `repr`, `str`, attributes,
 * `getIter`, `extend`, and the paths of `getitem`/`len` for a `PyStr`. The
 * expected texts are upstream's, from a program that defines the same classes
 * (`/tmp/ppp-java/p-cls.txt`); the objects are built by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeInterp, namedCode, newInterp } from '../../../helpers/sanskrit-fake-interp.js';
import { showFloat } from '../../../helpers/sanskrit-show.js';
import { BoundMethod } from '../../../../src/core/sanskrit/BoundMethod.js';
import { Builtin } from '../../../../src/core/sanskrit/Builtin.js';
import { Builtins } from '../../../../src/core/sanskrit/Builtins.js';
import { Fmt } from '../../../../src/core/sanskrit/Fmt.js';
import type { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { Memory } from '../../../../src/core/sanskrit/Memory.js';
import { Methods } from '../../../../src/core/sanskrit/Methods.js';
import { PyDict } from '../../../../src/core/sanskrit/PyDict.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyException } from '../../../../src/core/sanskrit/PyException.js';
import { PyFloat } from '../../../../src/core/sanskrit/PyFloat.js';
import { PyFunction } from '../../../../src/core/sanskrit/PyFunction.js';
import { PyInstance } from '../../../../src/core/sanskrit/PyInstance.js';
import { ArrayIter, StrIter } from '../../../../src/core/sanskrit/PyIter.js';
import { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { PyModule } from '../../../../src/core/sanskrit/PyModule.js';
import { PyNone } from '../../../../src/core/sanskrit/PyNone.js';
import { PyNotImplemented } from '../../../../src/core/sanskrit/PyNotImplemented.js';
import { PyOps } from '../../../../src/core/sanskrit/PyOps.js';
import type { SliceRange } from '../../../../src/core/sanskrit/PyOps-subscript.js';
import { PyRange } from '../../../../src/core/sanskrit/PyRange.js';
import { PySet } from '../../../../src/core/sanskrit/PySet.js';
import { PySlice } from '../../../../src/core/sanskrit/PySlice.js';
import { PyStr } from '../../../../src/core/sanskrit/PyStr.js';
import { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';
import { PyType } from '../../../../src/core/sanskrit/PyType.js';
import { PyView } from '../../../../src/core/sanskrit/PyView.js';
import { Types } from '../../../../src/core/sanskrit/Types.js';

beforeEach(() => {
  vi.spyOn(Fmt, 'reprStr').mockImplementation((s) => `'${s}'`);
  vi.spyOn(Fmt, 'repr').mockImplementation(showFloat);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const messageOf = (e: unknown): unknown => (e as PyError).exc.args[0];

function raised(fn: () => unknown): PyError {
  try {
    fn();
  } catch (e) {
    if (e instanceof PyError) return e;
    throw e;
  }
  throw new Error('nothing was raised');
}

/** A class of the program run by `interp`, with `members` as its dict. */
function makeClass(
  name: string,
  interp: Interp,
  members: Record<string, unknown> = {},
  parent: PyType = Types.OBJECT,
  exception = false,
): PyType {
  const t = new PyType(name, parent, exception, {
    dict: new Map(Object.entries(members)),
    qualname: name,
    module: '__main__',
  });
  t.interp = interp;
  return t;
}

const returning = (v: unknown, name = 'f'): Builtin => new Builtin(name, () => v);

describe('repr and str of the objects of a program', () => {
  it('an instance is <module.Class object> unless the class has __repr__ or __str__', () => {
    const interp = newInterp();
    const plain = new PyInstance(makeClass('C', interp));
    const r = new PyInstance(makeClass('R', interp, { __repr__: returning(PyStr.of('R!')) }));
    const s = new PyInstance(makeClass('S', interp, { __str__: returning('S!') }));
    expect([PyOps.repr(plain), PyOps.str(plain)]).toEqual(['<__main__.C object>', '<__main__.C object>']);
    expect([PyOps.repr(r), PyOps.str(r)]).toEqual(['R!', 'R!']);
    expect([PyOps.repr(s), PyOps.str(s)]).toEqual(['<__main__.S object>', 'S!']);
    expect(PyOps.repr(new PyList([r, s]))).toBe('[R!, <__main__.S object>]');
  });

  it('a __repr__ or __str__ that does not return a str is a TypeError naming the type', () => {
    const b = new PyInstance(makeClass('B', newInterp(), { __repr__: returning(5) }));
    expect(messageOf(raised(() => PyOps.repr(b)))).toBe('__repr__ returned non-string (type int)');
    // str of an instance with no __str__ is its repr
    expect(messageOf(raised(() => PyOps.str(b)))).toBe('__repr__ returned non-string (type int)');
    const s = new PyInstance(makeClass('B', newInterp(), { __str__: returning(PyNone.NONE) }));
    expect(messageOf(raised(() => PyOps.str(s)))).toBe('__str__ returned non-string (type NoneType)');
  });

  it('a class is <class module.Name>, a builtin type <class name>', () => {
    expect(PyOps.repr(makeClass('C', newInterp()))).toBe("<class '__main__.C'>");
    expect(PyOps.repr(Types.INT)).toBe("<class 'int'>");
    expect(PyOps.str(Types.INT)).toBe("<class 'int'>");
  });

  it('an exception of a class of the program takes its __repr__ and __str__, else the builtin forms', () => {
    const interp = newInterp();
    const plain = makeClass('E', interp, {}, Types.VALUE_ERROR, true);
    const e = new PyException(plain, ['a']);
    expect([PyOps.repr(e), PyOps.str(e)]).toEqual(["E('a')", 'a']);
    const both = makeClass(
      'ER',
      interp,
      { __repr__: returning('ER!'), __str__: returning('ES!') },
      Types.VALUE_ERROR,
      true,
    );
    const er = new PyException(both, ['a']);
    expect([PyOps.repr(er), PyOps.str(er)]).toEqual(['ER!', 'ES!']);
  });

  it('a function, a builtin and a bound method of each kind', () => {
    const fn = new PyFunction(namedCode('m'), new Map(), undefined, undefined, undefined);
    const interp = newInterp();
    const c = new PyInstance(makeClass('C', interp));
    expect(PyOps.repr(fn)).toBe('<function m>');
    expect(PyOps.repr(returning(1, 'len'))).toBe('<built-in function len>');
    expect(PyOps.repr(new BoundMethod(c, fn))).toBe('<bound method C.m of <__main__.C object>>');
    expect(PyOps.repr(new BoundMethod(c, new Builtin('__init__', () => 1)))).toBe(
      '<built-in method __init__ of C object>',
    );
    expect(PyOps.repr(new BoundMethod(5, new Builtin('bit_length', () => 1)))).toBe(
      '<built-in method bit_length of int object>',
    );
  });

  it('a module, NotImplemented, a slice and an iterator', () => {
    expect(PyOps.repr(new PyModule('m'))).toBe("<module 'm'>");
    expect(PyOps.repr(PyNotImplemented.INSTANCE)).toBe('NotImplemented');
    expect(PyOps.repr(new PySlice(1, PyNone.NONE, 'a'))).toBe("slice(1, None, 'a')");
    expect(PyOps.repr(new ArrayIter([1]))).toBe('<iterator object>');
  });

  it('a float is Fmt.repr of it, in a list too', () => {
    expect(PyOps.repr(new PyList([new PyFloat(2), new PyFloat(0.5)]))).toBe('[2.0, 0.5]');
  });

  it('a repr past the largest str is MemoryError, however it got there', () => {
    const real = PyOps.MAX_STRING;
    Object.defineProperty(PyOps, 'MAX_STRING', { value: 10, configurable: true });
    try {
      expect(PyOps.repr(new PyList(['abcd']))).toBe("['abcd']");
      expect(messageOf(raised(() => PyOps.repr(new PyList(['abcd', 'efgh', 'ij']))))).toBe('string too large');
    } finally {
      Object.defineProperty(PyOps, 'MAX_STRING', { value: real, configurable: true });
    }
  });

  it('excText: no args is empty, one arg its str (KeyError its repr), more a tuple repr', () => {
    expect(PyOps.excText(new PyException(Types.VALUE_ERROR, []))).toBe('');
    expect(PyOps.excText(new PyException(Types.VALUE_ERROR, ['a']))).toBe('a');
    expect(PyOps.excText(new PyException(Types.KEY_ERROR, ['a']))).toBe("'a'");
    expect(PyOps.excText(new PyException(Types.VALUE_ERROR, ['a', 2]))).toBe("('a', 2)");
  });
});

describe('attributes of the objects of a program', () => {
  // T15 ports the two builtins classAttr compares with: stand-ins that no class holds
  beforeEach(() => {
    vi.spyOn(Builtins, 'EXCEPTION_INIT', 'get').mockReturnValue(new Builtin('__init__', () => 1));
    vi.spyOn(Builtins, 'OBJECT_INIT', 'get').mockReturnValue(new Builtin('__init__', () => 2));
  });

  const method = new PyFunction(namedCode('m'), new Map(), undefined, undefined, undefined);

  function instance(): { c: PyInstance; type: PyType } {
    const type = makeClass('C', newInterp(), { k: 1, m: method });
    return { c: new PyInstance(type), type };
  }

  it('an instance attribute first, then the class: a function is bound, another value is as it is', () => {
    const { c } = instance();
    c.attrs.set('z', 7);
    expect(PyOps.getattr(c, 'z')).toBe(7);
    expect(PyOps.getattr(c, 'k')).toBe(1);
    const m = PyOps.getattr(c, 'm') as BoundMethod;
    expect([m instanceof BoundMethod, m.self, m.function]).toEqual([true, c, method]);
    expect(messageOf(raised(() => PyOps.getattr(c, 'nope')))).toBe("'C' object has no attribute 'nope'");
  });

  it('classAttr binds a method of a native class and the shared __init__ builtins, not other builtins', () => {
    const plain = new Builtin('f', () => 1);
    const native = Builtin.method('g', () => 1);
    const init = Builtins.EXCEPTION_INIT;
    const type = makeClass('C', newInterp(), { plain, native, __init__: init });
    const c = new PyInstance(type);
    expect(PyOps.getattr(c, 'plain')).toBe(plain);
    expect((PyOps.getattr(c, 'native') as BoundMethod).method).toBe(native);
    expect((PyOps.getattr(c, '__init__') as BoundMethod).method).toBe(init);
    const other = new PyInstance(makeClass('D', newInterp(), { __init__: Builtins.OBJECT_INIT }));
    expect((PyOps.getattr(other, '__init__') as BoundMethod).self).toBe(other);
  });

  it('a class: its dict and bases, __name__ and __qualname__, the text of the miss', () => {
    const { type } = instance();
    expect(PyOps.getattr(type, 'k')).toBe(1);
    expect(PyOps.getattr(type, 'm')).toBe(method);
    expect(PyOps.getattr(type, '__name__')).toEqual(PyStr.of('C'));
    expect(PyOps.getattr(type, '__qualname__')).toEqual(PyStr.of('C'));
    expect(messageOf(raised(() => PyOps.getattr(type, 'nope')))).toBe("type object 'C' has no attribute 'nope'");
  });

  it('a builtin type has __name__; any other name goes to Methods', () => {
    expect(PyOps.getattr(Types.VALUE_ERROR, '__name__')).toEqual(PyStr.of('ValueError'));
    const lookup = vi.spyOn(Methods, 'lookup').mockReturnValue(undefined);
    expect(messageOf(raised(() => PyOps.getattr(Types.INT, 'nope')))).toBe("'type' object has no attribute 'nope'");
    expect(lookup).toHaveBeenCalledWith(Types.INT, 'nope');
  });

  it('a builtin type called for __init__ gives what its lookup finds (T15 gives it the shared builtins)', () => {
    const init = new Builtin('__init__', () => 1);
    const lookup = vi.spyOn(PyType.prototype, 'lookup').mockReturnValue(init);
    expect(PyOps.getattr(Types.VALUE_ERROR, '__init__')).toBe(init);
    expect(lookup).toHaveBeenCalledWith('__init__');
    lookup.mockReturnValue(undefined);
    vi.spyOn(Methods, 'lookup').mockReturnValue(undefined);
    expect(messageOf(raised(() => PyOps.getattr(Types.VALUE_ERROR, '__init__')))).toBe(
      "'type' object has no attribute '__init__'",
    );
  });

  it('__name__ of a function, a builtin and a bound method', () => {
    const c = instance().c;
    expect(PyOps.getattr(method, '__name__')).toEqual(PyStr.of('m'));
    expect(PyOps.getattr(new Builtin('len', () => 1), '__name__')).toEqual(PyStr.of('len'));
    expect(PyOps.getattr(new BoundMethod(c, method), '__name__')).toEqual(PyStr.of('m'));
    vi.spyOn(Methods, 'lookup').mockReturnValue(undefined);
    expect(messageOf(raised(() => PyOps.getattr(5, '__name__')))).toBe("'int' object has no attribute '__name__'");
  });

  it('a method of a builtin type comes bound from Methods.lookup', () => {
    const append = Builtin.method('append', () => 1);
    vi.spyOn(Methods, 'lookup').mockReturnValue(append);
    const l = new PyList();
    const m = PyOps.getattr(l, 'append') as BoundMethod;
    expect([m.self, m.method]).toEqual([l, append]);
  });

  it('a module: its members, else the AttributeError naming it', () => {
    const m = new PyModule('m');
    m.putString('x', 'mx');
    expect(PyOps.getattr(m, 'x')).toEqual(PyStr.of('mx'));
    expect(messageOf(raised(() => PyOps.getattr(m, 'nope')))).toBe("module 'm' has no attribute 'nope'");
  });

  it("an exception: attributes set on it, args, its class when the class is the program's, else Methods", () => {
    const e = new PyException(Types.VALUE_ERROR, ['q']);
    expect(PyOps.getattr(e, 'args')).toEqual(new PyTuple(['q']));
    e.getAttrs().set('extra', 1);
    expect(PyOps.getattr(e, 'extra')).toBe(1);
    vi.spyOn(Methods, 'lookup').mockReturnValue(undefined);
    expect(messageOf(raised(() => PyOps.getattr(e, 'nope')))).toBe("'ValueError' object has no attribute 'nope'");
    const mine = new PyException(makeClass('E', newInterp(), { k: 1 }, Types.VALUE_ERROR, true), ['q']);
    expect(PyOps.getattr(mine, 'k')).toBe(1);
    expect(PyOps.getattr(mine, 'args')).toEqual(new PyTuple(['q']));
    expect(messageOf(raised(() => PyOps.getattr(mine, 'nope')))).toBe("'E' object has no attribute 'nope'");
    mine.getAttrs().set('args', 3);
    expect(PyOps.getattr(mine, 'args')).toBe(3);
  });

  it('setattr and delattr work on instances and classes of the program, and on exceptions', () => {
    const { c, type } = instance();
    PyOps.setattr(c, 'z', 7);
    PyOps.setattr(type, 'k', 2);
    expect([c.attrs.get('z'), PyOps.getattr(c, 'k')]).toEqual([7, 2]);
    PyOps.delattr(c, 'z');
    PyOps.delattr(type, 'k');
    expect([c.attrs.has('z'), type.dict?.has('k')]).toEqual([false, false]);
    const e = new PyException(Types.VALUE_ERROR, []);
    PyOps.setattr(e, 'code', 5);
    expect(e.attrs?.get('code')).toBe(5);
    PyOps.delattr(e, 'code');
    expect(e.attrs?.has('code')).toBe(false);
  });

  it('delattr of what is not there is the AttributeError of the type of the object', () => {
    const { c, type } = instance();
    expect(messageOf(raised(() => PyOps.delattr(c, 'z')))).toBe("'C' object has no attribute 'z'");
    expect(messageOf(raised(() => PyOps.delattr(type, 'nope')))).toBe("'type' object has no attribute 'nope'");
    const e = new PyException(Types.VALUE_ERROR, []);
    expect(messageOf(raised(() => PyOps.delattr(e, 'nope')))).toBe("'ValueError' object has no attribute 'nope'");
    expect(messageOf(raised(() => PyOps.delattr(5, 'nope')))).toBe("'int' object has no attribute 'nope'");
  });

  it('the instances and the classes written in Java cannot be changed', () => {
    const native = new PyType('date', Types.OBJECT, false);
    native.nativeClass = true;
    const d = new PyInstance(native);
    expect(messageOf(raised(() => PyOps.setattr(d, 'x', 1)))).toBe("attribute 'x' of 'date' objects is not writable");
    expect(messageOf(raised(() => PyOps.delattr(d, 'x')))).toBe("attribute 'x' of 'date' objects is not writable");
    expect(messageOf(raised(() => PyOps.setattr(native, 'x', 1)))).toBe(
      "cannot set 'x' attribute of immutable type 'date'",
    );
    expect(messageOf(raised(() => PyOps.delattr(native, 'x')))).toBe(
      "cannot set 'x' attribute of immutable type 'date'",
    );
  });

  it('setattr on a value with no dict is an AttributeError', () => {
    expect(messageOf(raised(() => PyOps.setattr(5, 'a', 1)))).toBe(
      "'int' object has no attribute 'a' and no __dict__ for setting new attributes",
    );
    expect(messageOf(raised(() => PyOps.setattr(Types.INT, 'a', 1)))).toBe(
      "'type' object has no attribute 'a' and no __dict__ for setting new attributes",
    );
  });
});

describe('iteration', () => {
  it('an object with next is an iterator: iterable, and its own iterator', () => {
    const it = new ArrayIter([1, 2]);
    expect(PyOps.isIterable(it)).toBe(true);
    expect(PyOps.getIter(it)).toBe(it);
    expect(PyOps.toArrayList(it)).toEqual([1, 2]);
    expect(PyOps.toArrayList(it)).toEqual([]);
  });

  it('isIterable is true for the containers and strs, false for the rest', () => {
    const iterable = [
      new PyList(),
      PyTuple.EMPTY,
      'a',
      PyStr.of('a'),
      new PyRange(0, 1, 1),
      new PyDict(),
      new PySet(),
      new PyView(new PyDict(), PyView.KEYS),
    ];
    expect(iterable.map((v) => PyOps.isIterable(v))).toEqual(iterable.map(() => true));
    expect([5, PyNone.NONE, true, new PyFloat(1), {}, null].map((v) => PyOps.isIterable(v))).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it('getIter of a PyStr walks code points and wraps each in a PyStr; of a bare str it does not', () => {
    const wrapped = PyOps.getIter(PyStr.of('a\u{1f600}'));
    expect([wrapped.next(), wrapped.next(), wrapped.next()]).toEqual([PyStr.of('a'), PyStr.of('\u{1f600}'), undefined]);
    const bare = PyOps.getIter('a\u{1f600}');
    expect([bare.next(), bare.next(), bare.next()]).toEqual(['a', '\u{1f600}', undefined]);
    expect(bare).toBeInstanceOf(StrIter);
  });

  it('getIter of a non-iterable names the type', () => {
    expect(messageOf(raised(() => PyOps.getIter(5)))).toBe("'int' object is not iterable");
  });

  it('toArrayList copies a list and a tuple, and stops an iterator past the limit', () => {
    const l = new PyList([1, 2]);
    const copy = PyOps.toArrayList(l);
    copy.push(3);
    expect(l.items).toEqual([1, 2]);
    const t = new PyTuple([1]);
    expect(PyOps.toArrayList(t)).toEqual([1]);
    expect(PyOps.toArrayList(t)).not.toBe(t.items);
    const real = PyOps.MAX_LIST;
    Object.defineProperty(PyOps, 'MAX_LIST', { value: 3, configurable: true });
    try {
      expect(PyOps.toArrayList('abc')).toEqual(['a', 'b', 'c']);
      expect(messageOf(raised(() => PyOps.toArrayList('abcd')))).toBe('sequence too large');
      expect(messageOf(raised(() => PyOps.toArrayList(new PyRange(0, 4, 1))))).toBe('range too large');
    } finally {
      Object.defineProperty(PyOps, 'MAX_LIST', { value: real, configurable: true });
    }
  });

  it('extend appends, counts the work of the items and the memory of their slots', () => {
    const interp = fakeInterp({});
    const items: unknown[] = [0];
    PyOps.extend(interp, items, new PyTuple([1, 2, 3]));
    expect(items).toEqual([0, 1, 2, 3]);
    expect([interp.workCount, interp.allocatedUnits]).toEqual([3, 3 * Memory.SLOT]);
  });

  it('extend refuses a list past the limit before changing it or counting anything', () => {
    const interp = fakeInterp({});
    const real = PyOps.MAX_LIST;
    Object.defineProperty(PyOps, 'MAX_LIST', { value: 3, configurable: true });
    try {
      const items: unknown[] = [0, 1];
      expect(messageOf(raised(() => PyOps.extend(interp, items, new PyList([1, 2]))))).toBe('list too large');
      expect([items, interp.workCount, interp.allocatedUnits]).toEqual([[0, 1], 0, 0]);
    } finally {
      Object.defineProperty(PyOps, 'MAX_LIST', { value: real, configurable: true });
    }
  });
});

describe('subscripts of a PyStr', () => {
  it('getitem and len take a PyStr as they take a bare str', () => {
    const s = PyStr.of('h\u{1f600}llo');
    expect(PyOps.getitem(s, 1)).toEqual(PyStr.of('\u{1f600}'));
    expect(PyOps.getitem(s, new PySlice(PyNone.NONE, PyNone.NONE, -1))).toEqual(PyStr.of('oll\u{1f600}h'));
    expect(PyOps.len(s)).toBe(5);
    expect(PyOps.len('h\u{1f600}')).toBe(2);
  });

  it('sliceRange fills start, count and step, and normIndex counts from the end', () => {
    const out: SliceRange = [0, 0, 0];
    PyOps.sliceRange(new PySlice(1, 4, PyNone.NONE), 6, out);
    expect(out).toEqual([1, 3, 1]);
    PyOps.sliceRange(new PySlice(PyNone.NONE, PyNone.NONE, -2), 5, out);
    expect(out).toEqual([4, 3, -2]);
    expect([PyOps.normIndex(2, 5, 'x'), PyOps.normIndex(-1, 5, 'x')]).toEqual([2, 4]);
    expect(messageOf(raised(() => PyOps.normIndex(5, 5, 'list')))).toBe('list index out of range');
  });
});
