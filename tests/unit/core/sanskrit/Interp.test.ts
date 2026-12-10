/**
 * `Interp` (T12): the public API, the limits, the frame bookkeeping and the
 * handler of each opcode that reaches into `PyOps`. `PyOps` is ported by
 * T13a/T13b, so these tests spy on its functions and check the arguments the
 * handler passes, what it leaves on the stack and the work and memory it
 * counts (the Java arm's statements); whole programs are in
 * `Interp.programs.test.ts`. The module-level code is assembled by hand: an
 * opcode on a stack the test built.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { assemble, execute, newInterp, namedCode, type Ins } from '../../../helpers/sanskrit-fake-interp.js';
import type { Clock } from '../../../../src/core/clock.js';
import { BoundMethod } from '../../../../src/core/sanskrit/BoundMethod.js';
import { Builtin } from '../../../../src/core/sanskrit/Builtin.js';
import { Builtins } from '../../../../src/core/sanskrit/Builtins.js';
import { PyNotImplemented } from '../../../../src/core/sanskrit/PyNotImplemented.js';
import { ExecutionLimitError } from '../../../../src/core/sanskrit/ExecutionLimitError.js';
import { Fmt } from '../../../../src/core/sanskrit/Fmt.js';
import { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { isStackOverflow } from '../../../../src/core/sanskrit/Interp-calls.js';
import { HANDLERS } from '../../../../src/core/sanskrit/Interp-run.js';
import { Memory } from '../../../../src/core/sanskrit/Memory.js';
import { Op } from '../../../../src/core/sanskrit/Op.js';
import { PyDict } from '../../../../src/core/sanskrit/PyDict.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyException } from '../../../../src/core/sanskrit/PyException.js';
import { PyFloat } from '../../../../src/core/sanskrit/PyFloat.js';
import { PyFunction } from '../../../../src/core/sanskrit/PyFunction.js';
import { PyInstance } from '../../../../src/core/sanskrit/PyInstance.js';
import { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { PyModule } from '../../../../src/core/sanskrit/PyModule.js';
import { PyNone } from '../../../../src/core/sanskrit/PyNone.js';
import { PyOps } from '../../../../src/core/sanskrit/PyOps.js';
import { PySet } from '../../../../src/core/sanskrit/PySet.js';
import { PySlice } from '../../../../src/core/sanskrit/PySlice.js';
import { PyStr } from '../../../../src/core/sanskrit/PyStr.js';
import { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';
import { PyType } from '../../../../src/core/sanskrit/PyType.js';
import { Types } from '../../../../src/core/sanskrit/Types.js';

afterEach(() => {
  vi.restoreAllMocks();
});

/** Runs `ops` over `consts` (and `names`) and returns what the code returns. */
function runOps(ops: readonly Ins[], consts: unknown[] = [], names: string[] = [], interp = newInterp()): unknown {
  return execute(interp, assemble(ops, { consts, names }));
}

const LOAD0: Ins = [Op.LOAD_CONST, 0];
const LOAD1: Ins = [Op.LOAD_CONST, 1];
const LOAD2: Ins = [Op.LOAD_CONST, 2];
const RET: Ins = [Op.RETURN];

/** The `PyError` a call throws, for the assertions on its type and message. */
function thrown(fn: () => unknown): PyError {
  try {
    fn();
  } catch (e) {
    if (e instanceof PyError) return e;
    throw e;
  }
  throw new Error('nothing thrown');
}

function messageOf(e: PyError): unknown {
  return e.exc.args[0];
}

describe('the handler table (D4)', () => {
  it('has a handler for every opcode of Op, and none above it', () => {
    const missing = Array.from({ length: Op.COUNT }, (_v, op) => op).filter((op) => HANDLERS[op] === undefined);
    expect(missing).toEqual([]);
    expect(HANDLERS.slice(Op.COUNT).filter((h) => h !== undefined)).toEqual([]);
  });

  it('refuses an opcode with no handler as Java does (IllegalStateException "bad opcode")', () => {
    expect(() => runOps([[Op.COUNT]])).toThrow('bad opcode 68');
  });
});

describe('the public API', () => {
  it('defines __name__ as "__main__" and makes modules importable', () => {
    const interp = newInterp();
    expect(PyStr.text(interp.globals.get('__name__') as PyStr)).toBe('__main__');
    expect(interp.getGlobalAsString('nope')).toBeUndefined();
    const m = new PyModule('palette');
    interp.addModule(m);
    expect(interp.getModule('palette')).toBe(m);
    expect(interp.getModule('other')).toBeUndefined();
  });

  it('setGlobal defines a variable the code reads with LOAD_GLOBAL', () => {
    const interp = newInterp();
    interp.setGlobal('answer', 42);
    expect(runOps([[Op.LOAD_GLOBAL, 0], RET], [], ['answer'], interp)).toBe(42);
  });

  it('LOAD_GLOBAL falls back to the builtins, then raises NameError', () => {
    const interp = newInterp(() => {}, { answer: 7 });
    expect(runOps([[Op.LOAD_GLOBAL, 0], RET], [], ['answer'], interp)).toBe(7);
    const e = thrown(() => runOps([[Op.LOAD_GLOBAL, 0], RET], [], ['missing'], interp));
    expect([e.exc.type, messageOf(e)]).toEqual([Types.NAME_ERROR, "name 'missing' is not defined"]);
  });

  it('compiles and runs a source, and run(Code) runs compiled code', () => {
    const interp = newInterp();
    interp.run('x = 3\n', 'a.py');
    expect(interp.globals.get('x')).toBe(3);
    interp.run(Interp.compile('y = 4\n', 'b.py'));
    expect(interp.globals.get('y')).toBe(4);
  });

  it('a syntax error is a PySyntaxError from compile', () => {
    expect(() => Interp.compile('def f(:\n', 'bad')).toThrow(
      'unexpected end of file: unclosed bracket (line 2, column 1)',
    );
  });

  it('getGlobalAsString is str(v) of a global, through PyStr.external', () => {
    const interp = newInterp();
    vi.spyOn(PyOps, 'str').mockReturnValue('\ud83dx');
    interp.setGlobal('g', 1);
    expect(interp.getGlobalAsString('g')).toBe(PyStr.external('\ud83dx'));
    expect(Interp.str(1)).toBe(PyStr.external('\ud83dx'));
  });

  it('isCallable, functionName and isNone', () => {
    const bi = new Builtin('len', () => 0);
    const fn = new PyFunction(namedCode('area'), new Map(), undefined, undefined, undefined);
    const userType = new PyType('Box', Types.OBJECT, false, { dict: new Map(), qualname: 'Box', module: '__main__' });
    const withCtor = new PyType('int', Types.OBJECT, false);
    withCtor.ctor = bi;
    const noCtor = new PyType('thing', Types.OBJECT, false);
    expect(
      [fn, bi, new BoundMethod(1, bi), userType, withCtor, noCtor, 1, 'x', PyNone.NONE].map((v) =>
        Interp.isCallable(v),
      ),
    ).toEqual([true, true, true, true, true, false, false, false, false]);
    expect([fn, bi, new BoundMethod(1, fn), new BoundMethod(1, bi), 5].map((v) => Interp.functionName(v))).toEqual([
      'area',
      'len',
      'area',
      'len',
      undefined,
    ]);
    expect([Interp.isNone(PyNone.NONE), Interp.isNone(0)]).toEqual([true, false]);
  });

  it('write gives the host the text through PyStr.external', () => {
    const out: string[] = [];
    newInterp((t) => out.push(t)).write('a\ud83dx');
    expect(out).toEqual([PyStr.external('a\ud83dx')]);
  });

  it('the clock is injected: the default is instant 0, setClock replaces it, the constructor takes one', () => {
    const interp = newInterp();
    expect(interp.currentTimeMillis()).toBe(0);
    const clock: Clock = { nowMillis: () => 1234, zone: 'UTC' };
    interp.setClock(clock);
    expect(interp.currentTimeMillis()).toBe(1234);
    expect(new Interp(() => {}, clock).currentTimeMillis()).toBe(1234);
  });

  it('the constructor installs the builtins: every type by name, the functions, type and NotImplemented', () => {
    const interp = new Interp(() => {});
    expect(interp.builtins.get('int')).toBe(Types.INT);
    expect(interp.builtins.get('ValueError')).toBe(Types.VALUE_ERROR);
    expect(interp.builtins.get('type')).toBe(Types.TYPE);
    expect(interp.builtins.get('NotImplemented')).toBe(PyNotImplemented.INSTANCE);
    expect((interp.builtins.get('len') as Builtin).name).toBe('len');
    expect(['math', 'json', 'time', 'datetime'].map((n) => interp.getModule(n)?.name)).toEqual([
      'math',
      'json',
      'time',
      'datetime',
    ]);
  });

  it('isStackOverflow recognises the engine error of a full stack and nothing else', () => {
    expect(isStackOverflow(new RangeError('Maximum call stack size exceeded'))).toBe(true);
    expect(isStackOverflow(new RangeError('Invalid array length'))).toBe(false);
    expect(isStackOverflow(new Error('Maximum call stack size exceeded'))).toBe(false);
    // Firefox (SpiderMonkey): an InternalError, a non-standard Error subclass, "too much recursion"
    const firefox = Object.assign(new Error('too much recursion'), { name: 'InternalError' });
    expect(isStackOverflow(firefox)).toBe(true);
    expect(isStackOverflow(Object.assign(new Error('script too large'), { name: 'InternalError' }))).toBe(false);
  });
});

describe('callFunction (the host API)', () => {
  it('calls a function of the program with positional and keyword arguments', () => {
    const interp = newInterp();
    interp.run('def f(a, b=2, *, k):\n    return k\n', 'f.py');
    const f = interp.globals.get('f');
    expect(interp.callFunction(f, [1], new Map([['k', 9]]))).toBe(9);
    expect(interp.callFunction(f, [1], new Map([['k', 8]]))).toBe(8);
    expect(thrown(() => interp.callFunction(f, [1], new Map())).exc.args[0]).toBe(
      "f() missing required keyword-only argument: 'k'",
    );
  });

  it('keyword arguments reach a builtin as a Map in their order, positional ones as an array', () => {
    const seen: unknown[] = [];
    const b = new Builtin(
      'b',
      () => 1,
      (_in, a, kw) => {
        seen.push(a, [...(kw ?? [])]);
        return PyNone.NONE;
      },
    );
    const interp = newInterp();
    expect(
      interp.callFunction(
        b,
        [1, 2],
        new Map([
          ['y', 1],
          ['x', 2],
        ]),
      ),
    ).toBe(PyNone.NONE);
    expect(seen).toEqual([
      [1, 2],
      [
        ['y', 1],
        ['x', 2],
      ],
    ]);
    expect(interp.callFunction(b, [3], undefined)).toBe(1);
  });

  it('a builtin that gives a bare string gives a PyStr; one that gives nothing gives None', () => {
    const interp = newInterp();
    expect(interp.callFunction(new Builtin('s', () => 'abc'), [], undefined)).toEqual(PyStr.of('abc'));
    expect(interp.callFunction(new Builtin('n', () => undefined), [], undefined)).toBe(PyNone.NONE);
  });

  it('a call counts one step; a builtin call too, and what a builtin returns is counted as memory', () => {
    const interp = newInterp();
    const allocated = vi.spyOn(interp, 'allocated');
    interp.callFunction(new Builtin('l', () => new PyList([1, 2])), [], undefined);
    expect(interp.getSteps()).toBe(1);
    expect(allocated).toHaveBeenCalledWith(Memory.OBJECT + 2 * Memory.SLOT);
  });

  it('calling a bound method of a builtin puts self first; of a function, runs the function with self', () => {
    const interp = newInterp();
    const seen: unknown[] = [];
    const bm = new BoundMethod('self', new Builtin('m', (_in, a) => (seen.push(a), 1)));
    expect(interp.callFunction(bm, [2], undefined)).toBe(1);
    expect(seen).toEqual([['self', 2]]);
    interp.run('def get(self, k):\n    return k\n', 'g.py');
    const get = interp.globals.get('get') as PyFunction;
    expect(interp.callFunction(new BoundMethod('s', get), [5], undefined)).toBe(5);
  });

  it('calling a type with a constructor runs it; without one, TypeError', () => {
    const interp = newInterp();
    const t = new PyType('thing', Types.OBJECT, false);
    expect(messageOf(thrown(() => interp.callFunction(t, [], undefined)))).toBe("cannot create 'thing' instances");
    t.ctor = new Builtin('thing', (_in, a) => a.length);
    expect(interp.callFunction(t, [1, 2], undefined)).toBe(2);
  });

  it('anything else is not callable', () => {
    expect(messageOf(thrown(() => newInterp().callFunction(5, [], undefined)))).toBe("'int' object is not callable");
  });
});

describe('limits', () => {
  it("tick throws ExecutionLimitError past maxSteps, whose message is upstream's", () => {
    const interp = newInterp();
    interp.setMaxSteps(2);
    interp.tick();
    interp.tick();
    expect(() => interp.tick()).toThrow(new ExecutionLimitError('instruction limit exceeded'));
    expect(interp.getSteps()).toBe(3);
  });

  it('work counts n >> 6 steps for n of 64 or more, and nothing below', () => {
    const interp = newInterp();
    interp.work(63);
    expect(interp.getSteps()).toBe(0);
    interp.work(64);
    interp.work(200);
    expect(interp.getSteps()).toBe(1 + 3);
  });

  it('work counts a size above 2^31 without wrapping (a Java long)', () => {
    const interp = newInterp();
    interp.work(2 ** 32);
    expect(interp.getSteps()).toBe(2 ** 26);
  });

  it('work throws past maxSteps', () => {
    const interp = newInterp();
    interp.setMaxSteps(5);
    expect(() => interp.work(64 * 6)).toThrow('instruction limit exceeded');
  });

  it('allocated is silent below Memory.MAX and raises MemoryError when the live set is over MAX_LIVE', () => {
    const interp = newInterp();
    interp.allocated(Memory.MAX);
    const live = vi.spyOn(Memory, 'live').mockReturnValue(Memory.MAX_LIVE + 1);
    expect(messageOf(thrown(() => interp.allocated(1)))).toBe('out of memory');
    expect(live).toHaveBeenCalledWith(interp);
  });

  it('allocated measures the live set when the count passes MAX, then counts from the new mark', () => {
    const interp = newInterp();
    const live = vi.spyOn(Memory, 'live').mockReturnValue(10);
    interp.allocated(Memory.MAX);
    expect(live).toHaveBeenCalledTimes(0);
    interp.allocated(1);
    expect(live).toHaveBeenCalledTimes(1);
    interp.allocated(5);
    expect(live).toHaveBeenCalledTimes(1);
  });

  it('made counts the work and the memory of a value that has a weight, and returns it', () => {
    const interp = newInterp();
    const work = vi.spyOn(interp, 'work');
    const allocated = vi.spyOn(interp, 'allocated');
    vi.spyOn(PyOps, 'size').mockReturnValue(3);
    const l = new PyList([1]);
    expect(interp.made(l)).toBe(l);
    expect(work).toHaveBeenCalledWith(3);
    expect(allocated).toHaveBeenCalledWith(Memory.OBJECT + Memory.SLOT);
    expect(interp.made(5)).toBe(5);
    expect(work).toHaveBeenCalledTimes(1);
  });

  it('setMaxDepth resizes pcs and hbase to the depth plus two', () => {
    const interp = newInterp();
    interp.setMaxDepth(7);
    expect([interp.pcs.length, interp.hbase.length]).toEqual([9, 9]);
  });

  it('a call at maxDepth raises RecursionError, and the depth comes back to 0', () => {
    const interp = newInterp();
    interp.setMaxDepth(0);
    const e = thrown(() => interp.run('x = 1\n', 'd.py'));
    expect([e.exc.type, messageOf(e)]).toEqual([Types.RECURSION_ERROR, 'maximum recursion depth exceeded']);
    expect(interp.depth).toBe(0);
  });

  it('a JS stack overflow in the loop is a RecursionError the program can catch (Java StackOverflowError)', () => {
    const interp = newInterp(() => {}, {
      boom: new Builtin('boom', () => {
        throw new RangeError('Maximum call stack size exceeded');
      }),
    });
    const e = thrown(() => interp.run('boom()\n', 'so.py'));
    expect([e.exc.type, messageOf(e)]).toEqual([Types.RECURSION_ERROR, 'maximum recursion depth exceeded']);
    expect(interp.depth).toBe(0);
  });

  it('any other failure of the host goes through untouched, and the frame is still popped', () => {
    const failure = new TypeError('host bug');
    const interp = newInterp(() => {}, {
      boom: new Builtin('boom', () => {
        throw failure;
      }),
    });
    expect(() => interp.run('boom()\n', 'f.py')).toThrow(failure);
    expect([interp.depth, interp.frames.length]).toEqual([0, 0]);
  });
});

describe('frames, handlers and tracebacks', () => {
  it('an error leaves a traceback entry per frame it goes through, outermost first in the message', () => {
    vi.spyOn(PyOps, 'excText').mockImplementation((e) => String(e.args[0]));
    const interp = newInterp();
    const e = thrown(() => interp.run('def f():\n    raise 1\ndef g():\n    f()\ng()\n', 'prog.py'));
    expect([e.getFile(), e.getLine()]).toEqual(['prog.py', 2]);
    expect(e.getMessage()).toBe(
      'Traceback (most recent call last):\n  File "prog.py", line 5, in <module>\n' +
        '  File "prog.py", line 4, in g\n  File "prog.py", line 2, in f\n' +
        'TypeError: exceptions must derive from BaseException',
    );
  });

  it('a bare raise adds no entry for its frame (the first raise is there)', () => {
    const interp = newInterp(() => {}, { ValueError: Types.VALUE_ERROR });
    const e = thrown(() => interp.run('try:\n    raise ValueError\nexcept ValueError:\n    raise\n', 'rr.py'));
    expect([e.getFile(), e.getLine()]).toEqual(['rr.py', 2]);
  });

  it('a caught exception remembers its error as its traceback; reraised, the entries continue', () => {
    const interp = newInterp(() => {}, { ValueError: Types.VALUE_ERROR });
    const e = thrown(() => interp.run('try:\n    raise ValueError\nexcept ValueError:\n    raise\n', 'tb2.py'));
    expect(e.exc.traceback).toBeInstanceOf(PyError);
    expect(e.exc.traceback?.getLine()).toBe(2);
  });

  it('an exception handled in a frame that raises another one is no longer handled outside it', () => {
    const probe: number[] = [];
    const interp = newInterp(() => {}, {
      ValueError: Types.VALUE_ERROR,
      TypeError: Types.TYPE_ERROR,
      probe: new Builtin('probe', (i) => (probe.push(i.handled.length), PyNone.NONE)),
    });
    interp.run(
      'def f():\n    try:\n        raise ValueError\n    except ValueError:\n        raise TypeError\n' +
        'try:\n    f()\nexcept TypeError:\n    probe()\nprobe()\n',
      'h.py',
    );
    expect(probe).toEqual([1, 0]);
    expect(interp.handled).toEqual([]);
  });
});

describe('opcodes that reach into PyOps (spied until T13)', () => {
  const OBJ = { tag: 'obj' };

  it('LOAD_ATTR replaces the top of the stack with getattr(top, name)', () => {
    const spy = vi.spyOn(PyOps, 'getattr').mockReturnValue('A');
    expect(runOps([LOAD0, [Op.LOAD_ATTR, 0], RET], [OBJ], ['attr'])).toBe('A');
    expect(spy.mock.calls).toEqual([[OBJ, 'attr']]);
  });

  it('STORE_ATTR sets name on the top with the value below it, and counts an attribute of memory', () => {
    const spy = vi.spyOn(PyOps, 'setattr').mockReturnValue(undefined);
    const interp = newInterp();
    const allocated = vi.spyOn(interp, 'allocated');
    expect(runOps([LOAD0, LOAD1, [Op.STORE_ATTR, 0], LOAD2, RET], ['v', OBJ, 'done'], ['attr'], interp)).toBe('done');
    expect(spy.mock.calls).toEqual([[OBJ, 'attr', 'v']]);
    expect(allocated).toHaveBeenCalledWith(Memory.ATTR);
  });

  it('DELETE_ATTR deletes name from the top', () => {
    const spy = vi.spyOn(PyOps, 'delattr').mockReturnValue(undefined);
    expect(runOps([LOAD0, [Op.DELETE_ATTR, 0], LOAD1, RET], [OBJ, 'done'], ['attr'])).toBe('done');
    expect(spy.mock.calls).toEqual([[OBJ, 'attr']]);
  });

  it('BINARY_OP calls binary(arg, a, b); a number result is not counted', () => {
    const spy = vi.spyOn(PyOps, 'binary').mockReturnValue(5);
    const interp = newInterp();
    const made = vi.spyOn(interp, 'made');
    expect(runOps([LOAD0, LOAD1, [Op.BINARY_OP, Op.BIN_ADD], RET], [2, 3], [], interp)).toBe(5);
    expect(spy.mock.calls).toEqual([[Op.BIN_ADD, 2, 3]]);
    expect(made).not.toHaveBeenCalled();
    spy.mockReturnValue(new PyFloat(2.5));
    expect(runOps([LOAD0, LOAD1, [Op.BINARY_OP, Op.BIN_DIV], RET], [2, 3], [], interp)).toEqual(new PyFloat(2.5));
    expect(made).not.toHaveBeenCalled();
  });

  it('BINARY_OP counts a new value (made) but not the operand returned as it is', () => {
    const interp = newInterp();
    const made = vi.spyOn(interp, 'made').mockImplementation((v) => v);
    vi.spyOn(PyOps, 'binary').mockReturnValue('new');
    expect(runOps([LOAD0, LOAD1, [Op.BINARY_OP, Op.BIN_ADD], RET], ['a', 'b'], [], interp)).toBe('new');
    expect(made.mock.calls).toEqual([['new']]);
  });

  it('BINARY_OP in place calls inplace(arg & 0xff, ...); a list that grew counts the added items', () => {
    const interp = newInterp();
    const work = vi.spyOn(interp, 'work');
    const allocated = vi.spyOn(interp, 'allocated');
    const l = new PyList([1]);
    const spy = vi.spyOn(PyOps, 'inplace').mockImplementation((_op, a) => {
      (a as PyList).items.push(2, 3);
      return a;
    });
    expect(runOps([LOAD0, LOAD1, [Op.BINARY_OP, Op.INPLACE | Op.BIN_ADD], RET], [l, 0], [], interp)).toBe(l);
    expect(spy.mock.calls[0]?.[0]).toBe(Op.BIN_ADD);
    expect(work).toHaveBeenCalledWith(2);
    expect(allocated).toHaveBeenCalledWith(Memory.SLOT * 2);
  });

  it('BINARY_OP in place on a list that shrank counts no negative work (max(0, ...))', () => {
    const interp = newInterp();
    const allocated = vi.spyOn(interp, 'allocated');
    const l = new PyList([1, 2]);
    vi.spyOn(PyOps, 'inplace').mockImplementation((_op, a) => (((a as PyList).items.length = 0), a));
    runOps([LOAD0, LOAD1, [Op.BINARY_OP, Op.INPLACE | Op.BIN_MUL], RET], [l, 0], [], interp);
    expect(allocated).toHaveBeenCalledWith(0);
  });

  it('BINARY_OP on two sets counts the work of reading them, and in place what an update added', () => {
    const interp = newInterp();
    const work = vi.spyOn(interp, 'work');
    const allocated = vi.spyOn(interp, 'allocated');
    vi.spyOn(PyOps, 'size').mockImplementation((o) => (o as PySet).size());
    const a = new PySet();
    a.add(1);
    const b = new PySet();
    b.add(2);
    b.add(3);
    vi.spyOn(PyOps, 'binary').mockReturnValue(5);
    runOps([LOAD0, LOAD1, [Op.BINARY_OP, Op.BIN_OR], RET], [a, b], [], interp);
    expect(work).toHaveBeenLastCalledWith(3);
    const grow = vi.spyOn(PyOps, 'inplace').mockImplementation((_op, x) => ((x as PySet).add(9), x));
    runOps([LOAD0, LOAD1, [Op.BINARY_OP, Op.INPLACE | Op.BIN_OR], RET], [a, b], [], interp);
    expect(work).toHaveBeenLastCalledWith(2); // s |= o reads o
    expect(allocated).toHaveBeenLastCalledWith(Memory.ENTRY);
    grow.mockImplementation((_op, x) => x);
    runOps([LOAD0, LOAD1, [Op.BINARY_OP, Op.INPLACE | Op.BIN_AND], RET], [a, b], [], interp);
    expect(work).toHaveBeenLastCalledWith(2); // s &= o reads s (now {1, 9})
    expect(allocated).toHaveBeenLastCalledWith(0);
  });

  it('the unary opcodes replace the top with negate, plus, invert and not isTrue', () => {
    vi.spyOn(PyOps, 'negate').mockReturnValue('neg');
    vi.spyOn(PyOps, 'plus').mockReturnValue('pos');
    vi.spyOn(PyOps, 'invert').mockReturnValue('inv');
    const isTrue = vi.spyOn(PyOps, 'isTrue').mockReturnValue(true);
    expect([Op.UNARY_NEG, Op.UNARY_POS, Op.UNARY_INVERT].map((op) => runOps([LOAD0, [op], RET], [1]))).toEqual([
      'neg',
      'pos',
      'inv',
    ]);
    expect(runOps([LOAD0, [Op.UNARY_NOT], RET], [1])).toBe(false);
    isTrue.mockReturnValue(false);
    expect(runOps([LOAD0, [Op.UNARY_NOT], RET], [1])).toBe(true);
  });

  it('COMPARE_OP calls compare(arg, a, b); two non-numbers count min(size) of work', () => {
    const interp = newInterp();
    const work = vi.spyOn(interp, 'work');
    const cmp = vi.spyOn(PyOps, 'compare').mockReturnValue(true);
    vi.spyOn(PyOps, 'size').mockImplementation((o) => (o === 'ab' ? 2 : 5));
    expect(runOps([LOAD0, LOAD1, [Op.COMPARE_OP, Op.CMP_LT], RET], ['ab', 'abcde'], [], interp)).toBe(true);
    expect(cmp.mock.calls).toEqual([[Op.CMP_LT, 'ab', 'abcde']]);
    expect(work).toHaveBeenCalledWith(2);
    work.mockClear();
    runOps([LOAD0, LOAD1, [Op.COMPARE_OP, Op.CMP_EQ], RET], [1, new PyFloat(2)], [], interp);
    expect(work).not.toHaveBeenCalled();
  });

  it('IS_OP answers sameObject, or its negation for argument 1', () => {
    const spy = vi.spyOn(PyOps, 'sameObject').mockReturnValue(true);
    expect([0, 1].map((arg) => runOps([LOAD0, LOAD1, [Op.IS_OP, arg], RET], [1, 2]))).toEqual([true, false]);
    spy.mockReturnValue(false);
    expect([0, 1].map((arg) => runOps([LOAD0, LOAD1, [Op.IS_OP, arg], RET], [1, 2]))).toEqual([false, true]);
  });

  it('CONTAINS_OP asks contains(container, item); a non-dict, non-set container counts its size as work', () => {
    const interp = newInterp();
    const work = vi.spyOn(interp, 'work');
    const spy = vi.spyOn(PyOps, 'contains').mockReturnValue(true);
    vi.spyOn(PyOps, 'size').mockReturnValue(7);
    const list = new PyList([1]);
    expect([0, 1].map((arg) => runOps([LOAD0, LOAD1, [Op.CONTAINS_OP, arg], RET], [3, list], [], interp))).toEqual([
      true,
      false,
    ]);
    expect(spy.mock.calls[0]).toEqual([list, 3]);
    expect(work).toHaveBeenCalledWith(7);
  });

  it('CONTAINS_OP in a dict or a set counts the work of hashing a str item only', () => {
    const interp = newInterp();
    const work = vi.spyOn(interp, 'work');
    vi.spyOn(PyOps, 'contains').mockReturnValue(false);
    vi.spyOn(PyOps, 'size').mockReturnValue(4);
    runOps([LOAD0, LOAD1, [Op.CONTAINS_OP], RET], [1, new PyDict()], [], interp);
    expect(work).not.toHaveBeenCalled();
    runOps([LOAD0, LOAD1, [Op.CONTAINS_OP], RET], ['key', new PySet()], [], interp);
    expect(work).toHaveBeenCalledWith(4);
  });

  it('GETITEM replaces the pair with getitem(obj, idx); a slice counts the made value, a str key its size', () => {
    const interp = newInterp();
    const made = vi.spyOn(interp, 'made').mockImplementation((v) => v);
    const work = vi.spyOn(interp, 'work');
    const spy = vi.spyOn(PyOps, 'getitem').mockReturnValue('item');
    vi.spyOn(PyOps, 'size').mockReturnValue(3);
    const slice = new PySlice(1, PyNone.NONE, PyNone.NONE);
    expect(runOps([LOAD0, LOAD1, [Op.GETITEM], RET], [OBJ, slice], [], interp)).toBe('item');
    expect(made).toHaveBeenCalledWith('item');
    runOps([LOAD0, LOAD1, [Op.GETITEM], RET], [OBJ, 'key'], [], interp);
    expect(work).toHaveBeenCalledWith(3);
    expect(spy.mock.calls.map((c) => c[1])).toEqual([slice, 'key']);
    work.mockClear();
    runOps([LOAD0, LOAD1, [Op.GETITEM], RET], [OBJ, 4], [], interp);
    expect(work).not.toHaveBeenCalled();
  });

  it('SETITEM pops the index, the object and the value; a slice or a dict key counts work and memory', () => {
    const interp = newInterp();
    const work = vi.spyOn(interp, 'work');
    const allocated = vi.spyOn(interp, 'allocated');
    const spy = vi.spyOn(PyOps, 'setitem').mockReturnValue(undefined);
    vi.spyOn(PyOps, 'size').mockImplementation((o) => (typeof o === 'string' ? o.length : 2));
    const slice = new PySlice(PyNone.NONE, PyNone.NONE, PyNone.NONE);
    const list = new PyList();
    const dict = new PyDict();
    const done: Ins = [Op.LOAD_CONST, 3];
    runOps([LOAD0, LOAD1, LOAD2, [Op.SETITEM], done, RET], ['v', list, slice, 'done'], [], interp);
    expect(work).toHaveBeenLastCalledWith(1 + 2); // size of the value 'v' and of the list
    expect(allocated).toHaveBeenLastCalledWith(Memory.SLOT * 1);
    runOps([LOAD0, LOAD1, LOAD2, [Op.SETITEM], done, RET], ['v', dict, 'abc', 'done'], [], interp);
    expect(work).toHaveBeenLastCalledWith(3);
    expect(allocated).toHaveBeenLastCalledWith(Memory.ENTRY);
    work.mockClear();
    runOps([LOAD0, LOAD1, LOAD2, [Op.SETITEM], done, RET], ['v', list, 0, 'done'], [], interp);
    expect(work).not.toHaveBeenCalled();
    expect(spy.mock.calls).toEqual([
      [list, slice, 'v'],
      [dict, 'abc', 'v'],
      [list, 0, 'v'],
    ]);
  });

  it('DELITEM pops the index and the object', () => {
    const spy = vi.spyOn(PyOps, 'delitem').mockReturnValue(undefined);
    expect(runOps([LOAD0, LOAD1, [Op.DELITEM], LOAD2, RET], [OBJ, 1, 'done'])).toBe('done');
    expect(spy.mock.calls).toEqual([[OBJ, 1]]);
  });

  it('JUMP_IF_FALSE and JUMP_IF_TRUE take a bool as it is and ask isTrue for any other value', () => {
    const isTrue = vi.spyOn(PyOps, 'isTrue').mockReturnValue(true);
    const ifFalse = (v: unknown): unknown =>
      runOps([LOAD0, [Op.JUMP_IF_FALSE, 3], LOAD1, [Op.RETURN]].concat([[Op.LOAD_CONST, 2], RET]) as Ins[], [
        v,
        'fell',
        'jumped',
      ]);
    expect([ifFalse(true), ifFalse(false)]).toEqual(['fell', 'jumped']);
    expect(isTrue).not.toHaveBeenCalled();
    expect(ifFalse(PyNone.NONE)).toBe('fell');
    isTrue.mockReturnValue(false);
    expect(ifFalse(PyNone.NONE)).toBe('jumped');
    const ifTrue = (v: unknown): unknown =>
      runOps([LOAD0, [Op.JUMP_IF_TRUE, 3], LOAD1, RET, LOAD2, RET], [v, 'fell', 'jumped']);
    expect([ifTrue(true), ifTrue(false)]).toEqual(['jumped', 'fell']);
    isTrue.mockReturnValue(true);
    expect(ifTrue(0)).toBe('jumped');
    expect(isTrue).toHaveBeenCalledTimes(3);
  });

  it('JUMP_IF_FALSE_KEEP and JUMP_IF_TRUE_KEEP keep the value when they jump and pop it when they do not', () => {
    const isTrue = vi.spyOn(PyOps, 'isTrue');
    const keep = (op: number, truth: boolean): unknown => {
      isTrue.mockReturnValue(truth);
      return runOps([LOAD0, [op, 3], LOAD1, RET], ['v', 'next']);
    };
    expect(keep(Op.JUMP_IF_FALSE_KEEP, false)).toBe('v');
    expect(keep(Op.JUMP_IF_FALSE_KEEP, true)).toBe('next');
    expect(keep(Op.JUMP_IF_TRUE_KEEP, true)).toBe('v');
    expect(keep(Op.JUMP_IF_TRUE_KEEP, false)).toBe('next');
  });

  it('a backward JUMP counts a step and a forward one does not; the step limit applies to it', () => {
    const interp = newInterp();
    interp.setMaxSteps(3);
    // 0: LOAD_CONST; 1: JUMP 3 (forward); 2: RETURN; 3: JUMP 2 (backward) ...
    expect(runOps([LOAD0, [Op.JUMP, 3], RET, [Op.JUMP, 2]], ['x'], [], interp)).toBe('x');
    expect(interp.getSteps()).toBe(1); // the backward jump
    const limited = newInterp();
    limited.setMaxSteps(0);
    expect(() => runOps([LOAD0, [Op.JUMP, 3], RET, [Op.JUMP, 2]], ['x'], [], limited)).toThrow(ExecutionLimitError);
  });

  it('GET_ITER replaces the top with getIter(top); FOR_ITER pushes the next item or pops the iterator and jumps', () => {
    const items = ['a', 'b'];
    const iter = { next: (): unknown => items.shift() };
    const spy = vi.spyOn(PyOps, 'getIter').mockReturnValue(iter);
    // 0 load, 1 GET_ITER, 2 FOR_ITER end=5, 3 POP, 4 JUMP 2, 5 LOAD_CONST 1, 6 RETURN
    const code: Ins[] = [LOAD0, [Op.GET_ITER], [Op.FOR_ITER, 5], [Op.POP], [Op.JUMP, 2], LOAD1, RET];
    const interp = newInterp();
    expect(runOps(code, [OBJ, 'end'], [], interp)).toBe('end');
    expect(spy.mock.calls).toEqual([[OBJ]]);
    expect(items).toEqual([]);
    expect(interp.getSteps()).toBe(2); // two backward jumps
  });

  it('LIST_APPEND checks the size limit, counts a slot and appends', () => {
    const interp = newInterp();
    const allocated = vi.spyOn(interp, 'allocated');
    const check = vi.spyOn(PyOps, 'checkList').mockReturnValue(undefined);
    const l = new PyList([1]);
    runOps([LOAD0, LOAD1, [Op.LIST_APPEND, 1], LOAD2, RET], [l, 'x', 'done'], [], interp);
    expect(l.items).toEqual([1, 'x']);
    expect(check).toHaveBeenCalledWith(2);
    expect(allocated).toHaveBeenCalledWith(Memory.SLOT);
  });

  it('LIST_EXTEND needs an iterable and hands the list items to PyOps.extend', () => {
    const interp = newInterp();
    const iterable = vi.spyOn(PyOps, 'isIterable').mockReturnValue(false);
    const extend = vi.spyOn(PyOps, 'extend').mockReturnValue(undefined);
    const l = new PyList();
    const run = (): unknown => runOps([LOAD0, LOAD1, [Op.LIST_EXTEND, 1], LOAD2, RET], [l, 5, 'done'], [], interp);
    expect(messageOf(thrown(run))).toBe('argument after * must be an iterable, not int');
    iterable.mockReturnValue(true);
    expect(run()).toBe('done');
    expect(extend).toHaveBeenCalledWith(interp, l.items, 5);
  });

  it('UNPACK of something that is neither a tuple nor a list goes through toArrayList', () => {
    const spy = vi.spyOn(PyOps, 'toArrayList').mockReturnValue(['p', 'q']);
    // the first item ends on top of the stack
    expect(runOps([LOAD0, [Op.UNPACK, 2], RET], [OBJ])).toBe('p');
    expect(spy.mock.calls).toEqual([[OBJ]]);
    expect(runOps([LOAD0, [Op.UNPACK, 2], RET], [new PyTuple(['t', 'u'])])).toBe('t');
    expect(runOps([LOAD0, [Op.UNPACK, 2], RET], [new PyList(['t', 'u'])])).toBe('t');
  });

  it('BUILD_STRING joins the parts, counts the string as made, and refuses one over MAX_STRING', () => {
    const interp = newInterp();
    const made = vi.spyOn(interp, 'made').mockImplementation((v) => v);
    expect(runOps([LOAD0, LOAD1, [Op.BUILD_STRING, 2], RET], [PyStr.of('ab'), 'cd'], [], interp)).toEqual(
      PyStr.of('abcd'),
    );
    expect(made).toHaveBeenCalledWith(PyStr.of('abcd'));
    const real = PyOps.MAX_STRING;
    Object.defineProperty(PyOps, 'MAX_STRING', { value: 3, configurable: true });
    try {
      expect(messageOf(thrown(() => runOps([LOAD0, LOAD1, [Op.BUILD_STRING, 2], RET], ['ab', 'cd'], [], interp)))).toBe(
        'string too large',
      );
    } finally {
      Object.defineProperty(PyOps, 'MAX_STRING', { value: real, configurable: true });
    }
  });

  it('FORMAT_VALUE converts with str, repr or ascii(repr), then formats with the spec if there is one', () => {
    vi.spyOn(PyOps, 'str').mockImplementation((v) => `str(${String(v)})`);
    vi.spyOn(PyOps, 'repr').mockImplementation((v) => `repr(${String(v)})`);
    vi.spyOn(Fmt, 'asciiStr').mockImplementation((r) => `ascii(${r})`);
    const format = vi.spyOn(Fmt, 'format').mockImplementation((v, spec) => `fmt(${String(v)},${spec})`);
    const interp = newInterp();
    vi.spyOn(interp, 'made').mockImplementation((v) => v);
    const text = (arg: number, withSpec: boolean): unknown =>
      runOps(
        withSpec ? [LOAD0, LOAD1, [Op.FORMAT_VALUE, arg | 4], RET] : [LOAD0, [Op.FORMAT_VALUE, arg], RET],
        [1, '>5'],
        [],
        interp,
      );
    expect([0, 1, 2, 3].map((arg) => text(arg, false))).toEqual(
      ['str(1)', 'str(str(1))', 'str(repr(1))', 'str(ascii(repr(1)))'].map((s) => PyStr.of(s)),
    );
    expect(text(1, true)).toEqual(PyStr.of('fmt(str(1),>5)'));
    expect(format).toHaveBeenCalledWith('str(1)', '>5');
  });
});

describe('stack, variable and cell opcodes', () => {
  it('DUP, DUP2, ROT2 and ROT3 shuffle the stack as the Java arms do', () => {
    const stack = (ops: Ins[]): unknown[] =>
      (runOps([...ops, [Op.BUILD_TUPLE, 4], RET], ['a', 'b', 'c', 'd']) as PyTuple).items;
    expect(stack([LOAD0, [Op.DUP], LOAD1, LOAD2])).toEqual(['a', 'a', 'b', 'c']);
    expect(stack([LOAD0, LOAD1, [Op.DUP2]])).toEqual(['a', 'b', 'a', 'b']);
    expect(stack([LOAD0, LOAD1, [Op.ROT2], LOAD2, [Op.LOAD_CONST, 3]])).toEqual(['b', 'a', 'c', 'd']);
    expect(stack([LOAD0, LOAD1, LOAD2, [Op.ROT3], [Op.LOAD_CONST, 3]])).toEqual(['c', 'a', 'b', 'd']);
  });

  it('POP discards the top', () => {
    expect(runOps([LOAD0, LOAD1, [Op.POP], RET], ['keep', 'drop'])).toBe('keep');
  });

  it('NOP does nothing', () => {
    expect(runOps([[Op.NOP], LOAD0, RET], ['x'])).toBe('x');
  });

  it('local slots: STORE_FAST, LOAD_FAST, DELETE_FAST and the unbound errors', () => {
    const run = (ops: Ins[]): unknown => execute(newInterp(), assemble(ops, { consts: ['v'], nslots: 1 }));
    expect(run([LOAD0, [Op.STORE_FAST, 0], [Op.LOAD_FAST, 0], RET])).toBe('v');
    expect(run([LOAD0, [Op.STORE_FAST, 0], [Op.DELETE_FAST, 0], LOAD0, RET])).toBe('v');
    expect(run([LOAD0, [Op.STORE_FAST, 0], [Op.DELETE_FAST_Q, 0], [Op.DELETE_FAST_Q, 0], LOAD0, RET])).toBe('v');
    const e = thrown(() => run([[Op.LOAD_FAST, 0], RET]));
    expect([e.exc.type, messageOf(e)]).toEqual([
      Types.UNBOUND_LOCAL,
      "cannot access local variable 'undefined' where it is not associated with a value",
    ]);
    expect(messageOf(thrown(() => run([[Op.DELETE_FAST, 0], RET])))).toContain('cannot access local variable');
  });

  it('cells: MAKE_CELL, STORE_CELL, LOAD_CELL, DELETE_CELL and DELETE_CELL_Q', () => {
    const run = (ops: Ins[]): unknown => execute(newInterp(), assemble(ops, { consts: ['v'], nslots: 1 }));
    const make: Ins[] = [[Op.MAKE_CELL, 0], LOAD0, [Op.STORE_CELL, 0]];
    expect(run([...make, [Op.LOAD_CELL, 0], RET])).toBe('v');
    expect(run([...make, [Op.DELETE_CELL, 0], [Op.DELETE_CELL_Q, 0], LOAD0, RET])).toBe('v');
    expect(messageOf(thrown(() => run([[Op.MAKE_CELL, 0], [Op.LOAD_CELL, 0], RET])))).toContain(
      'cannot access local variable',
    );
    expect(messageOf(thrown(() => run([[Op.MAKE_CELL, 0], [Op.DELETE_CELL, 0], RET])))).toContain(
      'cannot access local variable',
    );
  });

  it('LOAD_CLOSURE pushes the cell itself', () => {
    const interp = newInterp();
    const result = execute(interp, assemble([[Op.MAKE_CELL, 0], [Op.LOAD_CLOSURE, 0], RET], { nslots: 1 }));
    expect(result).toHaveProperty('value', undefined);
  });

  it('a free variable that has no value says so in its own words', () => {
    const interp = newInterp();
    interp.run('def outer():\n    z = 1\n    def inner():\n        return z\n    del z\n    return inner\n', 'c.py');
    const inner = interp.callFunction(interp.globals.get('outer'), [], undefined);
    expect(messageOf(thrown(() => interp.callFunction(inner, [], undefined)))).toBe(
      "cannot access free variable 'z' where it is not associated with a value in enclosing scope",
    );
  });

  it('globals: STORE_GLOBAL, DELETE_GLOBAL, DELETE_GLOBAL_Q', () => {
    const interp = newInterp();
    execute(
      interp,
      assemble([LOAD0, [Op.STORE_GLOBAL, 0], LOAD0, [Op.STORE_GLOBAL, 1], LOAD0, RET], {
        consts: ['v'],
        names: ['a', 'b'],
      }),
    );
    expect(interp.globals.get('a')).toBe('v');
    execute(
      interp,
      assemble([[Op.DELETE_GLOBAL, 0], [Op.DELETE_GLOBAL_Q, 1], [Op.DELETE_GLOBAL_Q, 1], LOAD0, RET], {
        consts: ['ok'],
        names: ['a', 'b'],
      }),
    );
    expect([...interp.globals.keys()]).toEqual(['__name__']);
    expect(messageOf(thrown(() => execute(interp, assemble([[Op.DELETE_GLOBAL, 0], RET], { names: ['a'] }))))).toBe(
      "name 'a' is not defined",
    );
  });
});

describe('instantiate and raise', () => {
  const userType = (name: string, dict: Map<string, unknown> = new Map(), exception = false): PyType =>
    new PyType(name, exception ? Types.EXCEPTION : Types.OBJECT, exception, {
      dict,
      qualname: name,
      module: '__main__',
    });

  function instantiateOf(t: PyType, args: unknown[] = [], kw?: Map<string, unknown>): unknown {
    return newInterp().callFunction(t, args, kw);
  }

  it('a class with __init__ of the program runs it with self and the arguments', () => {
    const interp = newInterp();
    interp.run('def init(self, a):\n    return None\ndef bad(self):\n    return 1\n', 'i.py');
    const t = userType('Box', new Map([['__init__', interp.globals.get('init')]]));
    const allocated = vi.spyOn(interp, 'allocated');
    const self = interp.callFunction(t, [7], undefined);
    expect(self).toBeInstanceOf(PyInstance);
    expect((self as PyInstance).type).toBe(t);
    expect(allocated).toHaveBeenCalledWith(Memory.ATTR);
    const bad = userType('Bad', new Map([['__init__', interp.globals.get('bad')]]));
    expect(messageOf(thrown(() => interp.callFunction(bad, [], undefined)))).toBe(
      "__init__() should return None, not 'int'",
    );
  });

  it('the __init__ of a native class is a Builtin method that gets self first', () => {
    const seen: unknown[] = [];
    const init = Builtin.method('__init__', (_in, a) => (seen.push(a.slice(1)), undefined));
    const t = userType('Date', new Map([['__init__', init]]));
    expect(instantiateOf(t, [1, 2])).toBeInstanceOf(PyInstance);
    expect(seen).toEqual([[1, 2]]);
    const kwInit = Builtin.methodKw('__init__', (_in, a, kw) => (seen.push([...(kw ?? [])]), 1));
    const t2 = userType('Date2', new Map([['__init__', kwInit]]));
    expect(messageOf(thrown(() => instantiateOf(t2, [], new Map([['y', 1]]))))).toBe(
      "__init__() should return None, not 'int'",
    );
    expect(seen).toEqual([[1, 2], [['y', 1]]]);
    const noneInit = Builtin.method('__init__', () => PyNone.NONE);
    expect(instantiateOf(userType('D3', new Map([['__init__', noneInit]])))).toBeInstanceOf(PyInstance);
  });

  it('a class with no __init__ takes no arguments', () => {
    vi.spyOn(PyType.prototype, 'lookup').mockReturnValue(undefined);
    const t = userType('Box');
    expect(instantiateOf(t)).toBeInstanceOf(PyInstance);
    expect(messageOf(thrown(() => instantiateOf(t, [1])))).toBe('Box() takes no arguments');
    expect(messageOf(thrown(() => instantiateOf(t, [], new Map([['k', 1]]))))).toBe('Box() takes no arguments');
  });

  it('object.__init__ is the same as none; BaseException.__init__ leaves the args set by the call', () => {
    const objectInit = new Builtin('__init__', () => PyNone.NONE);
    const excInit = new Builtin('__init__', () => PyNone.NONE);
    vi.spyOn(Builtins, 'OBJECT_INIT', 'get').mockReturnValue(objectInit);
    vi.spyOn(Builtins, 'EXCEPTION_INIT', 'get').mockReturnValue(excInit);
    const lookup = vi.spyOn(PyType.prototype, 'lookup').mockReturnValue(objectInit);
    expect(messageOf(thrown(() => instantiateOf(userType('Box'), [1])))).toBe('Box() takes no arguments');
    lookup.mockReturnValue(excInit);
    const e = instantiateOf(userType('Oops', new Map(), true), ['why', 2]);
    expect(e).toBeInstanceOf(PyException);
    expect((e as PyException).args).toEqual(['why', 2]);
    expect(messageOf(thrown(() => instantiateOf(userType('Oops', new Map(), true), [], new Map([['k', 1]]))))).toBe(
      'Oops() takes no keyword arguments',
    );
    lookup.mockReturnValue(new Builtin('__init__', () => PyNone.NONE));
    expect(messageOf(thrown(() => instantiateOf(userType('Odd', new Map(), true))))).toBe(
      "__init__ of class 'Odd' must be a function",
    );
  });

  it('raise: an exception, a class (instantiated if of the program), anything else is a TypeError', () => {
    const interp = newInterp();
    const exc = new PyException(Types.VALUE_ERROR, []);
    expect(interp.toRaise(exc).exc).toBe(exc);
    const builtinType = interp.toRaise(Types.VALUE_ERROR).exc;
    expect([builtinType.type, builtinType.args]).toEqual([Types.VALUE_ERROR, []]);
    vi.spyOn(PyType.prototype, 'lookup').mockReturnValue(undefined);
    const mine = userType('Oops', new Map(), true);
    const made = interp.toRaise(mine).exc;
    expect([made.type, made.args]).toEqual([mine, []]);
    expect(messageOf(interp.toRaise(5))).toBe('exceptions must derive from BaseException');
    expect(messageOf(interp.toRaise(Types.INT))).toBe('exceptions must derive from BaseException');
  });
});
