import { describe, expect, it } from 'vitest';
import { fakeInterp, namedCode } from '../../../helpers/sanskrit-fake-interp.js';
import { BoundMethod } from '../../../../src/core/sanskrit/BoundMethod.js';
import { Builtin } from '../../../../src/core/sanskrit/Builtin.js';
import { Cell } from '../../../../src/core/sanskrit/Cell.js';
import { Memory } from '../../../../src/core/sanskrit/Memory.js';
import { PyDict } from '../../../../src/core/sanskrit/PyDict.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyException } from '../../../../src/core/sanskrit/PyException.js';
import { PyFloat } from '../../../../src/core/sanskrit/PyFloat.js';
import { PyFunction } from '../../../../src/core/sanskrit/PyFunction.js';
import { PyInstance } from '../../../../src/core/sanskrit/PyInstance.js';
import { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { PyModule } from '../../../../src/core/sanskrit/PyModule.js';
import { PyOps } from '../../../../src/core/sanskrit/PyOps.js';
import { PyNone } from '../../../../src/core/sanskrit/PyNone.js';
import { PySet } from '../../../../src/core/sanskrit/PySet.js';
import { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';
import { PyType } from '../../../../src/core/sanskrit/PyType.js';
import { PyView } from '../../../../src/core/sanskrit/PyView.js';
import { Types } from '../../../../src/core/sanskrit/Types.js';

// Expected values were measured by running the upstream sanskrit.Memory
// (compiled from b066ee08c) on JDK 21. `live` was measured on an Interp whose
// globals were cleared: the unit counts below are the difference from the
// empty Interp, whose `modules` hold the host's builtin modules (T12); here
// `modules` starts empty, so the empty measure is 0.

function unitsOf(parts: Parameters<typeof fakeInterp>[0]): number {
  return Memory.live(fakeInterp(parts));
}

function globalsOf(entries: Record<string, unknown>): Map<string, unknown> {
  return new Map(Object.entries(entries));
}

function dictOf(...pairs: [unknown, unknown][]): PyDict {
  const d = new PyDict();
  for (const [k, v] of pairs) d.put(k, v);
  return d;
}

describe('Memory constants and weight', () => {
  it('has upstream limits', () => {
    expect(Memory.MAX).toBe(268435456);
    expect(Memory.MAX_LIVE).toBe(167772160);
    // SHARED (16) is private, as in Memory.java:33: 'counts a short str twice when it is met twice' covers it
    expect([Memory.SLOT, Memory.ENTRY, Memory.ATTR, Memory.OBJECT]).toEqual([8, 128, 64, 40]);
  });

  it('weighs a value without what it holds', () => {
    expect(Memory.weight('abc')).toBe(43);
    expect(Memory.weight(new PyList([1, 2]))).toBe(56);
    expect(Memory.weight(new PyTuple([1, 2, 3]))).toBe(64);
    expect(Memory.weight(dictOf([1, 1]))).toBe(168);
    const s = new PySet();
    s.add(1);
    s.add(2);
    expect(Memory.weight(s)).toBe(296);
    expect(Memory.weight(5)).toBe(0);
    expect(Memory.weight(PyNone.NONE)).toBe(0);
  });
});

describe('Memory.checkBuilt and checkParts', () => {
  const OUT_OF_MEMORY = 'out of memory';

  function text(call: () => void): string {
    try {
      call();
    } catch (e) {
      if (e instanceof PyError) return `${e.exc.type.name}: ${String(e.exc.args[0])}`;
      throw e;
    }
    return 'ok';
  }

  it('accepts exactly MAX_LIVE and refuses one unit more', () => {
    expect(text(() => Memory.checkBuilt(Memory.MAX_LIVE))).toBe('ok');
    expect(text(() => Memory.checkBuilt(Memory.MAX_LIVE + 1))).toBe(`MemoryError: ${OUT_OF_MEMORY}`);
  });

  it('checkParts refuses a count past PyOps.checkList first, then the built size', () => {
    expect(text(() => Memory.checkParts(PyOps.MAX_LIST + 1, 0))).toBe('MemoryError: list too large');
    expect(text(() => Memory.checkParts(1, Memory.MAX_LIVE))).toBe(`MemoryError: ${OUT_OF_MEMORY}`);
  });
});

describe('Memory.live', () => {
  it('is 0 for an interpreter that holds nothing', () => {
    expect(unitsOf({})).toBe(0);
  });

  it('counts a short str twice when it is met twice', () => {
    expect(unitsOf({ globals: globalsOf({ a: 'hello' }) })).toBe(109);
    expect(unitsOf({ globals: globalsOf({ a: 'hello', b: 'hello' }) })).toBe(218);
  });

  it('counts a list reached twice once', () => {
    const l = new PyList([1, 2]);
    expect(unitsOf({ globals: globalsOf({ a: l, b: l }) })).toBe(184);
  });

  it('walks tuples, dicts and sets inside a list', () => {
    const l = new PyList([
      new PyTuple([1, PyNone.NONE, new PyFloat(2.5)]),
      dictOf(['k', 1], [2, 'v']),
      (() => {
        const s = new PySet();
        s.add(1);
        s.add(2);
        return s;
      })(),
    ]);
    expect(unitsOf({ globals: globalsOf({ a: l }) })).toBe(866);
  });

  it('walks the attributes of an instance and its class', () => {
    const t = new PyType('C', Types.OBJECT, false, { dict: new Map(), qualname: 'C', module: '__main__' });
    const i = new PyInstance(t);
    i.attrs.set('x', 1);
    i.attrs.set('y', 'zz');
    expect(unitsOf({ globals: globalsOf({ o: i }) })).toBe(298);
  });

  it('walks the dict of a class and its parent', () => {
    const base = new PyType('B', Types.OBJECT, false, { dict: new Map(), qualname: 'B', module: '__main__' });
    const t = new PyType('C', base, false, { dict: new Map([['f', 1]]), qualname: 'C', module: '__main__' });
    expect(unitsOf({ globals: globalsOf({ C: t }) })).toBe(128);
  });

  it('walks a handled exception: its args and its attributes', () => {
    const e = new PyException(Types.VALUE_ERROR, ['m', 3]);
    e.getAttrs().set('a', 1);
    expect(unitsOf({ handled: [e] })).toBe(105);
  });

  it('walks a frame: ints and None cost nothing', () => {
    expect(unitsOf({ frames: [[1, undefined, 'abc', PyNone.NONE]] })).toBe(43);
  });

  it('walks a module: its members map and its values', () => {
    const m = new PyModule('m');
    m.members.set('s', 'text');
    m.members.set('n', 5);
    expect(unitsOf({ modules: new Map([['m', m]]) })).toBe(172);
  });

  it('walks a function: kwdefaults, defaults, and the cells of its closure', () => {
    const c = new Cell();
    c.value = 'cv';
    const c2 = new Cell();
    const globals = new Map<string, unknown>();
    const f = new PyFunction(namedCode('f'), globals, [1, 'd'], new Map([['k', 1]]), [c, c2]);
    globals.set('f', f);
    expect(unitsOf({ globals })).toBe(211);
  });

  it('walks a function with no defaults, no keyword defaults and no closure', () => {
    const globals = new Map<string, unknown>();
    globals.set('f', new PyFunction(namedCode('f'), globals, undefined, undefined, undefined));
    expect(unitsOf({ globals })).toBe(64);
  });

  it('walks a bound method (its self) and a view (its dict)', () => {
    const d = dictOf([1, 1]);
    const globals = globalsOf({
      bm: new BoundMethod('s', new Builtin('n', () => 1)),
      v: new PyView(d, PyView.KEYS),
    });
    expect(unitsOf({ globals })).toBe(337);
  });

  it('walks the function of a bound method of a program class', () => {
    const globals = new Map<string, unknown>();
    const fn = new PyFunction(namedCode('g'), globals, undefined, undefined, undefined);
    globals.set('bm', new BoundMethod('s', fn));
    // globals entry 64 + self "s" 41; the function shares the globals map already seen
    expect(unitsOf({ globals })).toBe(64 + 41);
  });

  it('counts a long str once per value (a JS string has no identity)', () => {
    const long = '0123456789abcdefXX';
    // Java counts two distinct String objects of equal text twice (244) and one object twice-referenced once (186).
    expect(unitsOf({ globals: globalsOf({ a: long, b: long }) })).toBe(186);
  });

  it('reports the work it did to the interpreter', () => {
    const i = fakeInterp({ globals: globalsOf({ a: new PyList([1, 2]) }) });
    Memory.live(i);
    // globals map: 1 visited; the list: 2 items
    expect(i.workCount).toBe(3);
  });
});
