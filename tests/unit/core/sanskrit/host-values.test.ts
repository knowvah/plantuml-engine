import { describe, expect, it } from 'vitest';
import { fakeInterp } from '../../../helpers/sanskrit-fake-interp.js';
import { Builtin } from '../../../../src/core/sanskrit/Builtin.js';
import { Memory } from '../../../../src/core/sanskrit/Memory.js';
import { PyDict } from '../../../../src/core/sanskrit/PyDict.js';
import { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { PyModule } from '../../../../src/core/sanskrit/PyModule.js';
import { PyOps } from '../../../../src/core/sanskrit/PyOps.js';
import { PyStr } from '../../../../src/core/sanskrit/PyStr.js';
import { Types } from '../../../../src/core/sanskrit/Types.js';

// What the host gives and takes: PyModule and Builtin (T4) now that PyStr
// exists. Expected values were measured by running the upstream classes
// (compiled from b066ee08c) on JDK 21.

const interp = fakeInterp();

describe('Builtin and PyStr', () => {
  it('call turns a string the body returns into a PyStr', () => {
    const b = new Builtin('f', () => 'txt');
    expect(b.call(interp, [])).toEqual(PyStr.of('txt'));
    expect(b.call(interp, [])).toBeInstanceOf(PyStr);
  });

  it('call leaves any other result as it is', () => {
    expect(new Builtin('f', () => 5).call(interp, [])).toBe(5);
  });

  it('callKw wraps the result too', () => {
    const b = Builtin.methodKw('f', () => 'txt');
    expect(b.callKw(interp, [], new Map())).toBeInstanceOf(PyStr);
  });

  it('Builtin.of hands the body bare strings for the PyStr it is given', () => {
    const b = Builtin.of('f', (_i, a) => (typeof a[0] === 'string' ? 'String' : 'other'));
    expect(b.call(interp, [PyStr.of('x')])).toEqual(PyStr.of('String'));
  });

  it('Builtin.of does not convert a str inside a list', () => {
    const b = Builtin.of('f', (_i, a) => ((a[0] as PyList).items[0] instanceof PyStr ? 'PyStr' : 'String'));
    expect(b.call(interp, [new PyList([PyStr.of('q')])])).toEqual(PyStr.of('PyStr'));
  });

  it('a type test of a PyStr or a string is `str`', () => {
    expect(PyOps.typeOf(PyStr.of('a'))).toBe(Types.STR);
    expect(PyOps.typeOf('a')).toBe(Types.STR);
  });
});

describe('PyModule', () => {
  it('put wraps the body so it is called with strings and answers a PyStr', () => {
    const m = new PyModule('m').put('kind', (_i, a) => (typeof a[0] === 'string' ? 'String' : 'other'));
    const b = m.get('kind') as Builtin;
    expect(b.name).toBe('kind');
    expect(b.call(interp, [PyStr.of('x')])).toEqual(PyStr.of('String'));
  });

  it('putString stores a PyStr', () => {
    const m = new PyModule('m').putString('s', 'v');
    expect(m.get('s')).toBeInstanceOf(PyStr);
    expect(m.get('s')).toEqual(PyStr.of('v'));
  });

  it('stringDict builds a dict of bare-string keys and PyStr values in the order of the map', () => {
    const d = PyModule.stringDict(
      new Map([
        ['b', '1'],
        ['a', '2'],
      ]),
    );
    const entries = [...d.map.values()];
    expect(entries.map((e) => e.key)).toEqual(['b', 'a']);
    expect(entries[0]?.value).toBeInstanceOf(PyStr);
    expect(entries.map((e) => String(e.value))).toEqual(['1', '2']);
  });

  it('putStringMap stores that dict', () => {
    const m = new PyModule('m').putStringMap('d', new Map([['k', 'v']]));
    expect(m.get('d')).toBeInstanceOf(PyDict);
    expect((m.get('d') as PyDict).get('k')).toEqual(PyStr.of('v'));
  });

  it('putPlain turns maps into dicts, arrays into lists and keeps strings as they are', () => {
    const m = new PyModule('m').putPlain(
      'c',
      new Map<string, unknown>([
        ['k', 'v'],
        ['l', ['x', 'y']],
        ['m', new Map()],
      ]),
    );
    const d = m.get('c') as PyDict;
    expect([...d.map.values()].map((e) => e.key)).toEqual(['k', 'l', 'm']);
    expect(d.get('k')).toBe('v');
    expect(d.get('l')).toBeInstanceOf(PyList);
    expect((d.get('l') as PyList).items).toEqual(['x', 'y']);
    expect(d.get('m')).toBeInstanceOf(PyDict);
  });

  it('putPlain of a bare string or a PyStr stores it unchanged', () => {
    const p = PyStr.of('w');
    const m = new PyModule('m').putPlain('a', 'v').putPlain('b', p);
    expect(m.get('a')).toBe('v');
    expect(m.get('b')).toBe(p);
  });

  it('putPlain refuses a non-string dict key, an unsupported value and null', () => {
    const m = new PyModule('m');
    expect(() => m.putPlain('c', new Map([[1, 'v']]))).toThrow('dict keys must be strings');
    expect(() => m.putPlain('c', 5)).toThrow('unsupported value: number');
    expect(() => m.putPlain('c', undefined)).toThrow('unsupported value: null');
    expect(() => m.putPlain('c', null)).toThrow('unsupported value: null');
    expect(() => m.putPlain('c', new Set())).toThrow('unsupported value: Set');
  });
});

describe('Memory with PyStr', () => {
  it('weighs a PyStr like a string: OBJECT plus its units', () => {
    expect(Memory.weight(PyStr.of('abcd'))).toBe(44);
  });

  it('live counts a PyStr global as its string', () => {
    // upstream: one short PyStr global is 109 units (64 for the globals map, 40 + 5 for "hello")
    expect(Memory.live(fakeInterp({ globals: new Map([['a', PyStr.of('hello')]]) }))).toBe(109);
  });
});
