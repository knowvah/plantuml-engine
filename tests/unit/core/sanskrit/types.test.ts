import { describe, expect, it, vi } from 'vitest';
import { fakeInterp, namedCode } from '../../../helpers/sanskrit-fake-interp.js';
import { BoundMethod } from '../../../../src/core/sanskrit/BoundMethod.js';
import { Builtins } from '../../../../src/core/sanskrit/Builtins.js';
import { Builtin } from '../../../../src/core/sanskrit/Builtin.js';
import { ExecutionLimitError } from '../../../../src/core/sanskrit/ExecutionLimitError.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyException } from '../../../../src/core/sanskrit/PyException.js';
import { PyFunction } from '../../../../src/core/sanskrit/PyFunction.js';
import { PyInstance } from '../../../../src/core/sanskrit/PyInstance.js';
import { PyModule } from '../../../../src/core/sanskrit/PyModule.js';
import { PyNone } from '../../../../src/core/sanskrit/PyNone.js';
import { PyOps } from '../../../../src/core/sanskrit/PyOps.js';
import { PySyntaxError } from '../../../../src/core/sanskrit/PySyntaxError.js';
import { PyType } from '../../../../src/core/sanskrit/PyType.js';
import { Types } from '../../../../src/core/sanskrit/Types.js';

const interp = fakeInterp();

/** A class of the program: a non-null dict marks it (PyType.java:75-77). */
function userClass(name: string, parent: PyType, module = '__main__'): PyType {
  return new PyType(name, parent, parent.exception, { dict: new Map(), qualname: name, module });
}

describe('Types', () => {
  it('builds the hierarchy Types.java:9-52 spells out', () => {
    expect(Types.BOOL.parent).toBe(Types.INT);
    expect(Types.MODULE_NOT_FOUND.parent).toBe(Types.IMPORT_ERROR);
    expect(Types.UNBOUND_LOCAL.parent).toBe(Types.NAME_ERROR);
    expect(Types.KEY_ERROR.parent).toBe(Types.LOOKUP_ERROR);
    expect(Types.BASE_EXCEPTION.exception).toBe(true);
    expect(Types.INT.exception).toBe(false);
    expect(Types.BUILTIN.name).toBe('builtin_function_or_method');
  });

  it('lists the 31 types of ALL in upstream order and leaves out the view and iterator types', () => {
    expect(Types.ALL).toHaveLength(31);
    expect(Types.ALL[0]).toBe(Types.OBJECT);
    expect(Types.ALL[10]).toBe(Types.RANGE);
    expect(Types.ALL[11]).toBe(Types.BASE_EXCEPTION);
    expect(Types.ALL[30]).toBe(Types.MODULE_NOT_FOUND);
    expect(Types.ALL).not.toContain(Types.SLICE);
    expect(Types.ALL).not.toContain(Types.NOT_IMPLEMENTED_TYPE);
  });

  it('has OBJECT as the only type without a parent (PyType.lookup relies on it)', () => {
    const roots = Object.values(Types).filter((t): t is PyType => t instanceof PyType && t.parent === undefined);
    expect(roots).toEqual([Types.OBJECT]);
  });
});

describe('PyType', () => {
  it('lookup finds a name only the base defines', () => {
    const base = userClass('Base', Types.OBJECT);
    base.dict?.set('size', 3);
    const derived = userClass('Derived', base);
    expect(derived.lookup('size')).toBe(3);
  });

  it('lookup prefers the nearest definition', () => {
    const base = userClass('Base', Types.OBJECT);
    base.dict?.set('size', 3);
    const derived = userClass('Derived', base);
    derived.dict?.set('size', 4);
    expect(derived.lookup('size')).toBe(4);
  });

  it('lookup answers undefined for a name nobody defines', () => {
    expect(userClass('A', Types.OBJECT).lookup('nope')).toBeUndefined();
    expect(Types.INT.lookup('nope')).toBeUndefined();
  });

  it('lookup of __init__ reaches the builtin initialisers (PyType.java:89-93)', () => {
    expect(userClass('E', Types.EXCEPTION).lookup('__init__')).toBe(Builtins.EXCEPTION_INIT);
    expect(userClass('K', Types.KEY_ERROR).lookup('__init__')).toBe(Builtins.EXCEPTION_INIT);
    expect(userClass('A', Types.OBJECT).lookup('__init__')).toBe(Builtins.OBJECT_INIT);
    expect(Types.INT.lookup('__init__')).toBe(Builtins.OBJECT_INIT);
    expect(Builtins.EXCEPTION_INIT).not.toBe(Builtins.OBJECT_INIT);
  });

  it('a class that defines __init__ hides the builtin one', () => {
    const own = userClass('A', Types.OBJECT);
    own.dict?.set('__init__', 7);
    expect(own.lookup('__init__')).toBe(7);
    expect(userClass('B', own).lookup('__init__')).toBe(7);
  });

  it('names a builtin type by its name and a class by module.qualname', () => {
    expect(Types.INT.fullName()).toBe('int');
    expect(Types.INT.reportName()).toBe('int');
    const box = userClass('Box', Types.OBJECT, 'palette');
    expect(box.fullName()).toBe('palette.Box');
    expect(box.reportName()).toBe('palette.Box');
    const main = userClass('Box', Types.OBJECT);
    expect(main.fullName()).toBe('__main__.Box');
    expect(main.reportName()).toBe('Box');
  });

  it('isSubtypeOf walks the parents, itself included', () => {
    expect(Types.BOOL.isSubtypeOf(Types.INT)).toBe(true);
    expect(Types.INT.isSubtypeOf(Types.INT)).toBe(true);
    expect(Types.INT.isSubtypeOf(Types.BOOL)).toBe(false);
    expect(Types.KEY_ERROR.isSubtypeOf(Types.EXCEPTION)).toBe(true);
  });

  it('isClass is true only with a dict; nativeClass, ctor and interp start unset', () => {
    const plain = new PyType('plain', Types.OBJECT, false);
    expect(userClass('A', Types.OBJECT).isClass()).toBe(true);
    expect(Types.INT.isClass()).toBe(false);
    expect(Types.INT.nativeClass).toBe(false);
    expect(plain.ctor).toBeUndefined();
    expect(Types.INT.ctor?.name).toBe('int');
    expect(Types.INT.interp).toBeUndefined();
  });
});

describe('PyOps.err and Builtin error helpers', () => {
  it('Builtin.typeError builds a TypeError carrying the message as its one argument', () => {
    const e = Builtin.typeError('x');
    expect(e).toBeInstanceOf(PyError);
    expect(e.exc.type).toBe(Types.TYPE_ERROR);
    expect(e.exc.args).toEqual(['x']);
  });

  it('runtimeError and valueError use their types', () => {
    expect(Builtin.runtimeError('r').exc.type).toBe(Types.RUNTIME_ERROR);
    expect(Builtin.valueError('v').exc.type).toBe(Types.VALUE_ERROR);
  });

  it('Builtin.none is None', () => {
    expect(Builtin.none()).toBe(PyNone.NONE);
  });
});

describe('Builtin', () => {
  it('method and methodKw mark the builtin as a method of a native class', () => {
    expect(new Builtin('f', () => 1).isMethod).toBe(false);
    expect(Builtin.method('m', () => 1).isMethod).toBe(true);
    expect(Builtin.methodKw('k', () => 1).isMethod).toBe(true);
  });

  it('call runs the body with the interpreter and the arguments', () => {
    const b = new Builtin('add', (_in, a) => (a[0] as number) + (a[1] as number));
    expect(b.call(interp, [2, 3])).toBe(5);
  });

  it('methodKw passes no keywords through the positional entry point', () => {
    const b = Builtin.methodKw('k', (_in, a, kw) => [a.length, kw]);
    expect(b.call(interp, [1])).toEqual([1, undefined]);
    const kw = new Map([['x', 1]]);
    expect(b.callKw(interp, [], kw)).toEqual([0, kw]);
  });

  it('callKw on a builtin without a keyword body is a TypeError naming the function', () => {
    const b = new Builtin('len', () => 0);
    try {
      b.callKw(interp, [], new Map());
      expect.unreachable();
    } catch (e) {
      expect((e as PyError).exc.type).toBe(Types.TYPE_ERROR);
      expect((e as PyError).exc.args).toEqual(['len() takes no keyword arguments']);
    }
  });
});

describe('PyError', () => {
  function error(type: PyType = Types.VALUE_ERROR): PyError {
    return new PyError(new PyException(type, ['boom']));
  }

  it('reads its message as typeName: text, once the exception text is known', () => {
    vi.spyOn(PyOps, 'excText').mockReturnValue('boom');
    expect(error().getMessage()).toBe('ValueError: boom');
    expect(error().message).toBe('ValueError: boom');
    vi.restoreAllMocks();
  });

  it('leaves the colon out when the text is empty', () => {
    vi.spyOn(PyOps, 'excText').mockReturnValue('');
    expect(error().getMessage()).toBe('ValueError');
    vi.restoreAllMocks();
  });

  it('prints frames outermost first under a Traceback header', () => {
    vi.spyOn(PyOps, 'excText').mockReturnValue('boom');
    const e = error();
    e.addFrame('<main>', 7, 'inner'); // innermost first
    e.addFrame('<main>', 2, '<module>');
    expect(e.getMessage()).toBe(
      'Traceback (most recent call last):\n' +
        '  File "<main>", line 2, in <module>\n' +
        '  File "<main>", line 7, in inner\n' +
        'ValueError: boom',
    );
    expect(e.getFile()).toBe('<main>');
    expect(e.getLine()).toBe(7);
    vi.restoreAllMocks();
  });

  it('keeps at most 50 frames but the position of the first', () => {
    const e = error();
    for (let i = 1; i <= 60; i++) e.addFrame('f', i, 'g');
    vi.spyOn(PyOps, 'excText').mockReturnValue('');
    expect(e.getMessage().split('\n')).toHaveLength(1 + 50 + 1);
    expect(e.getLine()).toBe(1);
    vi.restoreAllMocks();
  });

  it('has no file and line 0 before any frame', () => {
    const e = error();
    expect(e.getFile()).toBeUndefined();
    expect(e.getLine()).toBe(0);
    expect(e.reraised).toBe(false);
  });

  it('typeName is the report name of the class: a program class in __main__ drops the module', () => {
    expect(new PyError(new PyException(userClass('MyError', Types.EXCEPTION), [])).typeName()).toBe('MyError');
    expect(new PyError(new PyException(userClass('MyError', Types.EXCEPTION, 'palette'), [])).typeName()).toBe(
      'palette.MyError',
    );
  });

  it('text is PyOps.excText of the exception', () => {
    expect(error().text()).toBe('boom');
  });

  it('continues the traceback of an exception caught before', () => {
    const exc = new PyException(Types.VALUE_ERROR, []);
    const first = new PyError(exc);
    first.addFrame('a.py', 3, 'f');
    exc.traceback = first;
    const second = new PyError(exc);
    expect(second.getFile()).toBe('a.py');
    expect(second.getLine()).toBe(3);
    second.addFrame('a.py', 9, 'g');
    vi.spyOn(PyOps, 'excText').mockReturnValue('');
    expect(second.getMessage()).toBe(
      'Traceback (most recent call last):\n  File "a.py", line 9, in g\n  File "a.py", line 3, in f\nValueError',
    );
    expect(first.getMessage()).not.toContain('line 9');
    vi.restoreAllMocks();
  });

  it('reraise marks the error so the frame gets no second entry', () => {
    const e = PyError.reraise(new PyException(Types.VALUE_ERROR, []));
    expect(e.reraised).toBe(true);
  });
});

describe('PySyntaxError and ExecutionLimitError', () => {
  it('PySyntaxError adds the position, with the column counted from 1', () => {
    const e = new PySyntaxError('invalid syntax', 4, 2);
    expect(e.message).toBe('invalid syntax (line 4, column 3)');
    expect([e.detail, e.line, e.col]).toEqual(['invalid syntax', 4, 2]);
  });

  it('ExecutionLimitError carries its message and is an Error', () => {
    const e = new ExecutionLimitError('too many steps');
    expect(e).toBeInstanceOf(Error);
    expect(e.message).toBe('too many steps');
  });
});

describe('PyException, PyInstance, PyFunction, BoundMethod, PyModule', () => {
  it('PyException creates attrs on first use and then returns the same map', () => {
    const e = new PyException(Types.VALUE_ERROR, [1]);
    expect(e.attrs).toBeUndefined();
    const m = e.getAttrs();
    m.set('code', 3);
    expect(e.getAttrs()).toBe(m);
    expect(e.attrs?.get('code')).toBe(3);
    expect(e.traceback).toBeUndefined();
  });

  it('PyInstance keeps attributes in insertion order', () => {
    const i = new PyInstance(Types.OBJECT);
    i.attrs.set('b', 1);
    i.attrs.set('a', 2);
    expect([...i.attrs.keys()]).toEqual(['b', 'a']);
    expect(i.type).toBe(Types.OBJECT);
  });

  it('BoundMethod names a function by its code and a builtin by its name', () => {
    const fn = new PyFunction(namedCode('area'), new Map(), [], undefined, []);
    expect(new BoundMethod(1, fn).name()).toBe('area');
    expect(new BoundMethod(1, fn).method).toBeUndefined();
    const b = new Builtin('append', () => 1);
    const bm = new BoundMethod('self', b);
    expect(bm.name()).toBe('append');
    expect(bm.function).toBeUndefined();
    expect(bm.self).toBe('self');
  });

  it('PyFunction keeps its five parts', () => {
    const globals = new Map<string, unknown>();
    const fn = new PyFunction(namedCode('f'), globals, [1], undefined, []);
    expect(fn.globals).toBe(globals);
    expect(fn.defaults).toEqual([1]);
    expect(fn.kwdefaults).toBeUndefined();
  });

  it('PyModule.get answers a member or undefined, and chains stay on the module', () => {
    const m = new PyModule('math');
    m.members.set('pi', 3);
    expect(m.get('pi')).toBe(3);
    expect(m.get('e')).toBeUndefined();
    expect(m.name).toBe('math');
  });
});
