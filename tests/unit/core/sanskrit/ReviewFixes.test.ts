/**
 * Regression tests for the code-review fixes of the sanskrit runtime (performance and robustness; every output is
 * the jar's).
 */
import { describe, expect, it, vi } from 'vitest';
import { javaStringHashCode } from '../../../../src/core/sanskrit/java-hash.js';
import { javaEquals, javaHashCode, javaKeyKind } from '../../../../src/core/sanskrit/java-object.js';
import { JavaLinkedHashMap } from '../../../../src/core/sanskrit/JavaLinkedHashMap.js';
import {
  isDigit,
  isLetter,
  isLowerCase,
  isTitleCase,
  isUpperCase,
} from '../../../../src/core/sanskrit/Methods-case.js';
import { isSpace } from '../../../../src/core/sanskrit/Methods-strutil.js';
import { ExecutionLimitError } from '../../../../src/core/sanskrit/ExecutionLimitError.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyException } from '../../../../src/core/sanskrit/PyException.js';
import { PySyntaxError } from '../../../../src/core/sanskrit/PySyntaxError.js';
import { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';
import { Types } from '../../../../src/core/sanskrit/Types.js';
import { collecting, run } from '../../../helpers/sanskrit-run.js';

const INT_MAX = 2147483647;

describe('split of a long text', () => {
  it('returns every item instead of overflowing the argument list', () => {
    expect(run("print(len(('a ' * 200000).split()))\nprint(len(('a ' * 200000).rsplit()))")).toBe('200000\n200000\n');
  });
});

describe('repeating an empty list', () => {
  it('returns immediately for the largest count', () => {
    expect(run(`print([] * ${INT_MAX})\nl = []\nl *= ${INT_MAX}\nprint(l)\nprint(${INT_MAX} * [])`)).toBe(
      '[]\n[]\n[]\n',
    );
  });

  it('keeps the behaviour of a non-empty list', () => {
    expect(run('l = [1, 2]\nl *= 2\nprint(l, [3] * 3, [1] * 0, [1] * -1)')).toBe('[1, 2, 1, 2] [3, 3, 3] [] []\n');
  });
});

/** A map as `PyDict` builds it, with a spy on `equals`. */
function spiedMap(): { map: JavaLinkedHashMap<unknown, number>; calls: () => number } {
  let calls = 0;
  const map = new JavaLinkedHashMap<unknown, number>(
    javaHashCode,
    (a, b) => {
      calls++;
      return javaEquals(a, b);
    },
    javaKeyKind,
  );
  return { map, calls: () => calls };
}

describe('JavaLinkedHashMap key kinds', () => {
  it('never calls equals for 20000 identity keys', () => {
    const { map, calls } = spiedMap();
    const keys = Array.from({ length: 20000 }, () => ({}));
    keys.forEach((k, i) => map.put(k, i));
    expect(map.size).toBe(20000);
    expect(map.get(keys[19999])).toBe(19999);
    expect(map.containsKey({})).toBe(false);
    for (const k of keys) map.remove(k);
    expect(map.size).toBe(0);
    expect(calls()).toBe(0);
  });

  it('never calls equals for 2^14 strings of one hash', () => {
    const { map, calls } = spiedMap();
    let texts = [''];
    for (let i = 0; i < 14; i++) texts = texts.flatMap((t) => [`${t}Aa`, `${t}BB`]);
    expect(new Set(texts.map(javaStringHashCode)).size).toBe(1);
    texts.forEach((t, i) => map.put(t, i));
    expect(map.size).toBe(2 ** 14);
    expect(map.get(texts[12345])).toBe(12345);
    for (const t of texts) map.remove(t);
    expect(map.size).toBe(0);
    expect(calls()).toBe(0);
  });

  it('still calls equals on a custom probe of the hash of a stored string', () => {
    const { map, calls } = spiedMap();
    map.put('ab', 1);
    let probed: unknown;
    const custom = {
      equals: (o: unknown) => ((probed = o), false),
      hashCode: () => javaStringHashCode('ab'),
    };
    expect(map.get(custom)).toBeUndefined();
    expect(calls()).toBe(1);
    expect(probed).toBe('ab');
  });

  it('compares a custom probe with the stored keys of its hash in insertion order, before and after chaining', () => {
    const { map } = spiedMap();
    const seen: unknown[] = [];
    const customOf = (name: string) => ({
      name,
      equals: (o: unknown) => (seen.push(typeof o === 'string' ? o : (o as { name: string }).name), false),
      hashCode: () => javaStringHashCode('Aa'),
    });
    map.put('Aa', 1);
    map.put(customOf('X'), 2);
    map.put('BB', 3);
    map.put('Cc', 4);
    map.remove('Aa');
    seen.length = 0;
    expect(map.get(customOf('probe'))).toBeUndefined();
    expect(seen).toEqual(['X', 'BB']);
    map.put('Aa', 5);
    seen.length = 0;
    expect(map.get(customOf('probe'))).toBeUndefined();
    expect(seen).toEqual(['X', 'BB', 'Aa']);
    map.clear();
    map.put('BB', 6);
    seen.length = 0;
    expect(map.get(customOf('probe'))).toBeUndefined();
    expect(seen).toEqual(['BB']);
  });

  it('keeps insertion order across kinds and removal, and reports the last entry', () => {
    const { map } = spiedMap();
    const o = {};
    const t = new PyTuple([1]);
    map.put('a', 1);
    map.put(o, 2);
    map.put(t, 3);
    map.put(7, 4);
    expect([...map.values()]).toEqual([1, 2, 3, 4]);
    expect(map.lastEntry()).toEqual([7, 4]);
    expect(map.remove(o)).toBe(2);
    expect(map.lastEntry()).toEqual([7, 4]);
    map.remove(7);
    expect(map.lastEntry()).toEqual([t, 3]);
    map.clear();
    expect(map.lastEntry()).toBeUndefined();
    expect(map.get('a')).toBeUndefined();
  });

  it('never calls equals for 2000 tuple keys that each hold a distinct instance', () => {
    const { map, calls } = spiedMap();
    const keys = Array.from({ length: 2000 }, () => new PyTuple([{}, 1]));
    keys.forEach((k, i) => map.put(k, i));
    expect(map.get(keys[1234])).toBe(1234);
    expect(map.get(new PyTuple([{}, 1]))).toBeUndefined();
    expect(calls()).toBe(0);
  });

  it('runs a dict keyed by tuples of instances and a module of many functions', () => {
    const program =
      'class A:\n    pass\nd = {}\nfor i in range(3000):\n    d[(A(), i)] = i\nprint(len(d))\n' +
      Array.from({ length: 500 }, (_v, i) => `def f${i}():\n    return ${i}\n`).join('') +
      'print(f0() + f499())\n';
    expect(run(program)).toBe('3000\n499\n');
  });

  it('drains a dict with popitem from the end', () => {
    expect(
      run("d = {1: 'a', 'x': 'b', (1, 2): 'c'}\nprint(d.popitem(), d.popitem(), d)\nd[5] = 1\nprint(d.popitem())"),
    ).toBe("((1, 2), 'c') ('x', 'b') {1: 'a'}\n(5, 1)\n");
  });
});

describe('String.hashCode of long strings', () => {
  /** The uncached `String.hashCode` loop. */
  const reference = (t: string): number => {
    let h = 0;
    for (let i = 0; i < t.length; i++) h = (Math.imul(31, h) + t.charCodeAt(i)) | 0;
    return h;
  };

  it('hashes a reused long string once, as the JDK caches String.hash', () => {
    const long = 'xy'.repeat(5000);
    const first = javaStringHashCode(long);
    const spy = vi.spyOn(String.prototype, 'charCodeAt');
    try {
      expect(javaStringHashCode(long)).toBe(first);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
    expect(first).toBe(reference(long));
  });

  it('gives the uncached value for short strings and after the memo evicts', () => {
    const texts = Array.from({ length: 40 }, (_v, i) => `${i}:`.padEnd(2000, 'q'));
    for (const t of texts) javaStringHashCode(t);
    for (const t of texts) expect(javaStringHashCode(t)).toBe(reference(t));
    expect(javaStringHashCode('hello')).toBe(99162322);
  });
});

describe('ASCII fast path of the character predicates', () => {
  const cases: [string, (cp: number) => boolean, RegExp][] = [
    ['isDigit', isDigit, /^\p{Nd}$/u],
    ['isLetter', isLetter, /^\p{L}$/u],
    ['isUpperCase', isUpperCase, /^\p{Uppercase}$/u],
    ['isLowerCase', isLowerCase, /^\p{Lowercase}$/u],
    ['isTitleCase', isTitleCase, /^\p{Lt}$/u],
  ];
  it.each(cases)('%s agrees with its regex for all 128 code points', (_n, fn, re) => {
    for (let cp = 0; cp < 128; cp++) expect(fn(cp), `cp ${cp}`).toBe(re.test(String.fromCodePoint(cp)));
  });

  it('isSpace is exactly 9-13, 28-31 and 32 below 128', () => {
    for (let c = 0; c < 128; c++) expect(isSpace(c), `cp ${c}`).toBe((c >= 9 && c <= 13) || (c >= 28 && c <= 32));
  });
});

describe('PyError', () => {
  it('computes message from a prototype getter and stays an Error', () => {
    const e = new PyError(new PyException(Types.VALUE_ERROR, ['bad']));
    expect(Object.hasOwn(e, 'message')).toBe(false);
    expect(e.message).toBe('ValueError: bad');
    expect(e).toBeInstanceOf(PyError);
    expect(e).toBeInstanceOf(Error);
    e.addFrame('f.py', 3, '<module>');
    expect(e.message).toBe('Traceback (most recent call last):\n  File "f.py", line 3, in <module>\nValueError: bad');
  });

  it('leaves Error.stackTraceLimit as it found it', () => {
    const before = Error.stackTraceLimit;
    new PyError(new PyException(Types.VALUE_ERROR, []));
    expect(Error.stackTraceLimit).toBe(before);
  });
});

describe('the frames after a RecursionError of a full host stack', () => {
  it('are all removed when the error is caught', () => {
    for (let i = 0; i < 20; i++) {
      const { interp, text } = collecting();
      interp.run(
        'def f(n):\n    return 0 if n == 0 else list(map(f, [n - 1]))[0]\ntry:\n    f(2000)\nexcept RecursionError:\n    print("caught")\n',
        'unit.py',
      );
      expect(text()).toBe('caught\n');
      expect([interp.frames.length, interp.handled.length]).toEqual([0, 0]);
    }
  });
});

describe('the names of the host errors', () => {
  it('name ExecutionLimitError and PySyntaxError', () => {
    expect(new ExecutionLimitError('x').name).toBe('ExecutionLimitError');
    expect(new PySyntaxError('bad', 1, 0).name).toBe('PySyntaxError');
    expect(String(new PySyntaxError('bad', 1, 0))).toBe('PySyntaxError: bad (line 1, column 1)');
  });
});
