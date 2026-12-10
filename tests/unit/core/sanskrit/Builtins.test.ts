import { describe, expect, it, vi } from 'vitest';
import { fakeInterp, newInterp } from '../../../helpers/sanskrit-fake-interp.js';
import { BUILD_CLASS } from '../../../../src/core/sanskrit/Builtins-build-class.js';
import { attrOrNull } from '../../../../src/core/sanskrit/Builtins-attr.js';
import { parseInt as parseIntText } from '../../../../src/core/sanskrit/Builtins-convert.js';
import { Builtins } from '../../../../src/core/sanskrit/Builtins.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyException } from '../../../../src/core/sanskrit/PyException.js';
import { PyInstance } from '../../../../src/core/sanskrit/PyInstance.js';
import { PyNone } from '../../../../src/core/sanskrit/PyNone.js';
import { PyOps } from '../../../../src/core/sanskrit/PyOps.js';
import { PyType } from '../../../../src/core/sanskrit/PyType.js';
import { Types } from '../../../../src/core/sanskrit/Types.js';

// Messages and counts are read off Builtins.java at b066ee08c (the cited lines); whole-program
// behaviour, with the jar's output as the expected value, is Builtins.programs.test.ts.

function message(f: () => unknown): string {
  try {
    f();
  } catch (e) {
    if (e instanceof PyError) return String(e.exc.args[0]);
    throw e;
  }
  throw new Error('did not throw');
}

describe('Builtins.install (Builtins.java:14-26)', () => {
  it('names every builtin type, the functions, type and NotImplemented', () => {
    const interp = newInterp();
    const names = [...interp.builtins.keys()].sort();
    expect(names).toEqual(
      [
        ...Types.ALL.map((t) => t.name),
        'abs',
        'all',
        'any',
        'bin',
        'callable',
        'chr',
        'delattr',
        'divmod',
        'enumerate',
        'filter',
        'format',
        'getattr',
        'hasattr',
        'hex',
        'isinstance',
        'issubclass',
        'len',
        'map',
        'max',
        'min',
        'oct',
        'ord',
        'pow',
        'print',
        'repr',
        'reversed',
        'round',
        'setattr',
        'sorted',
        'sum',
        'zip',
        'type',
        'NotImplemented',
      ].sort(),
    );
  });

  it('gives the types a constructor, the exception types one that keeps the arguments', () => {
    newInterp();
    expect(
      [
        Types.INT,
        Types.FLOAT,
        Types.STR,
        Types.BOOL,
        Types.LIST,
        Types.TUPLE,
        Types.DICT,
        Types.SET,
        Types.RANGE,
        Types.OBJECT,
        Types.TYPE,
      ].map((t) => t.ctor?.name),
    ).toEqual(['int', 'float', 'str', 'bool', 'list', 'tuple', 'dict', 'set', 'range', 'object', 'type']);
    const e = Types.KEY_ERROR.ctor?.call(fakeInterp(), [1, 2]) as PyException;
    expect(e.type).toBe(Types.KEY_ERROR);
    expect(e.args).toEqual([1, 2]);
    expect(Types.SLICE.ctor).toBeUndefined();
  });

  it('installing twice leaves the single __init__ objects alone', () => {
    const exc = Builtins.EXCEPTION_INIT;
    const obj = Builtins.OBJECT_INIT;
    newInterp();
    expect([Builtins.EXCEPTION_INIT, Builtins.OBJECT_INIT]).toEqual([exc, obj]);
    expect(Builtins.EXCEPTION_INIT).toBe(Types.BASE_EXCEPTION.initMethod);
    expect(Builtins.OBJECT_INIT).toBe(Types.OBJECT.initMethod);
  });

  it('count: the argument counts of Builtins.java:91-98', () => {
    expect(message(() => Builtins.count('f', [], 1, 1))).toBe('f() takes exactly 1 argument (0 given)');
    expect(message(() => Builtins.count('f', [1, 2], 0, 1))).toBe('f() takes from 0 to 1 argument (2 given)');
    expect(message(() => Builtins.count('f', [1], 2, 2147483647))).toBe('f() takes at least 2 arguments (1 given)');
  });
});

describe('the __init__ of the builtin types (Builtins.java:61-76)', () => {
  const interp = fakeInterp();

  it('BaseException.__init__ replaces the args of the exception', () => {
    const e = new PyException(Types.VALUE_ERROR, [1]);
    expect(Builtins.EXCEPTION_INIT.call(interp, [e, 'a', 'b'])).toBe(PyNone.NONE);
    expect(e.args).toEqual(['a', 'b']);
  });

  it('BaseException.__init__ refuses anything but an exception', () => {
    const msg = "descriptor '__init__' requires an exception object";
    expect(message(() => Builtins.EXCEPTION_INIT.call(interp, []))).toBe(msg);
    expect(message(() => Builtins.EXCEPTION_INIT.call(interp, [5]))).toBe(msg);
  });

  it('object.__init__ takes only the instance', () => {
    expect(Builtins.OBJECT_INIT.call(interp, [new PyInstance(Types.OBJECT)])).toBe(PyNone.NONE);
    const msg = 'object.__init__() takes exactly one argument (the instance to initialize)';
    expect(message(() => Builtins.OBJECT_INIT.call(interp, []))).toBe(msg);
    expect(message(() => Builtins.OBJECT_INIT.call(interp, [1, 2]))).toBe(msg);
  });
});

describe('BUILD_CLASS refusals (Builtins.java:37-46)', () => {
  const interp = fakeInterp();

  it('a base that is not a class, a native class, a builtin type', () => {
    expect(message(() => BUILD_CLASS.call(interp, [undefined, 'C', 'C', 5]))).toBe(
      "a class base must be a class, not 'int'",
    );
    const native = new PyType('date', Types.OBJECT, false, { dict: new Map(), qualname: 'date', module: 'datetime' });
    native.nativeClass = true;
    expect(message(() => BUILD_CLASS.call(interp, [undefined, 'C', 'C', native]))).toBe(
      "subclassing the native class 'datetime.date' is not supported",
    );
    expect(message(() => BUILD_CLASS.call(interp, [undefined, 'C', 'C', Types.STR]))).toBe(
      "subclassing the builtin type 'str' is not supported",
    );
  });
});

describe('parseInt (Builtins.java:106-166)', () => {
  it('reads signs, prefixes, underscores and bases', () => {
    expect(parseIntText('  -0x_ff ', 16)).toBe(-255);
    expect(parseIntText('0B1_1', 0)).toBe(3);
    expect(parseIntText('0o7', 8)).toBe(7);
    expect(parseIntText('+z', 36)).toBe(35);
    expect(parseIntText('0', 0)).toBe(0);
    expect(parseIntText('-0', 10)).toBe(0);
    expect(parseIntText('\u0001 12  ', 10)).toBe(12);
  });
});

describe('attrOrNull (Builtins.java:399-408)', () => {
  it('answers undefined for an AttributeError and rethrows any other error', () => {
    expect(attrOrNull(new PyInstance(Types.OBJECT), 'zz')).toBeUndefined();
    const spy = vi.spyOn(PyOps, 'getattr').mockImplementation(() => {
      throw PyOps.err(Types.VALUE_ERROR, 'boom');
    });
    expect(message(() => attrOrNull(1, 'x'))).toBe('boom');
    spy.mockImplementation(() => {
      throw new RangeError('host');
    });
    expect(() => attrOrNull(1, 'x')).toThrow(RangeError);
    spy.mockRestore();
  });
});
