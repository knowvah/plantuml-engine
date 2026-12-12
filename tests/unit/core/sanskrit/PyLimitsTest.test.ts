/**
 * Port of `PyLimitsTest` (9 `@Test`s, `src/test/java/sanskrit/PyLimitsTest.java:32-127` at b066ee08c): deep
 * programs end with a Python error, a dict changed during an iteration is detected, sorting never fails.
 */
import { describe, expect, it } from 'vitest';
import { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { PyOps } from '../../../../src/core/sanskrit/PyOps.js';
import { PySyntaxError } from '../../../../src/core/sanskrit/PySyntaxError.js';
import { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';
import { repeat, run, thrown } from '../../../helpers/sanskrit-run.js';

const NAME = 'limits.py';

describe('PyLimitsTest', () => {
  it('longChainsAreAcceptedUpToTheLimit (:33-35)', () => {
    expect(run(`x = 1${repeat(' + 1', 899)}\nprint(x)\n`, NAME)).toBe('900\n');
  });

  it('longChainsAreRejectedNotOverflowed (:38-46)', () => {
    const programs = [
      `x = 1${repeat(' + 1', 5000)}\n`,
      `x = a${repeat('.b', 5000)}\n`,
      `x = f${repeat('()', 5000)}\n`,
      `x = f${repeat('[0]', 5000)}\n`,
      `x = [1 ${repeat('for a in [1] ', 5000)}]\n`,
    ];
    for (const source of programs) {
      const e = thrown(() => Interp.compile(source, NAME)) as PySyntaxError;
      expect(e).toBeInstanceOf(PySyntaxError);
      expect(e.detail).toBe('too many levels of nesting');
    }
  });

  it('longElifChainDoesNotRecurseInTheParser (:49-60)', () => {
    let source = "x = 400\nif x == 0:\n    print('zero')\n";
    for (let i = 1; i < 500; i++) source += `elif x == ${i}:\n    print(${i})\n`;
    source += "else:\n    print('other')\n";
    expect(run(source, NAME)).toBe('400\n');
    // and a longer one, which a recursive parser could not read, is refused by the limit
    let longer = 'x = 1\nif x == 0:\n    pass\n';
    for (let i = 1; i < 20000; i++) longer += `elif x == ${i}:\n    pass\n`;
    expect(thrown(() => Interp.compile(longer, NAME))).toBeInstanceOf(PySyntaxError);
  });

  it('deepTupleKeysAreRefused (:63-67)', () => {
    const source =
      't = ()\nfor i in range(150):\n    t = (t,)\nprint({t: 1}[t])\nfor i in range(5000):\n    t = (t,)\n' +
      "try:\n    {t: 1}\nexcept RecursionError as e:\n    print('RecursionError')\n";
    expect(run(source, NAME)).toBe('1\nRecursionError\n');
  });

  it('dictChangedDuringIteration (:72-81)', () => {
    const source =
      'def grow():\n    d = {1: 1, 2: 2}\n    for k in d:\n        d[k + 10] = 1\n' +
      'def swap():\n    d = {1: 1, 2: 2, 3: 3}\n    for k in d:\n        if k == 1:\n            del d[2]\n            d[7] = 7\n' +
      'def clear():\n    d = {1: 1, 2: 2}\n    for k, v in d.items():\n        d.clear()\n' +
      'def pop():\n    d = {1: 1, 2: 2, 3: 3}\n    for v in d.values():\n        d.pop(1)\n' +
      'for f in [grow, swap, clear, pop]:\n    try:\n        f()\n    except RuntimeError as e:\n        print(e)\n' +
      'd = {1: 1, 2: 2, 3: 3}\nfor k in d:\n    d[k] = 0\n    d.setdefault(k, 5)\nprint(d)\n';
    const message = 'dictionary changed size during iteration\n';
    expect(run(source, NAME)).toBe(`${message}${message}${message}${message}{1: 0, 2: 0, 3: 0}\n`);
  });

  it('sortIsStable (:86-95)', () => {
    const source =
      'class P:\n    def __init__(self, k, tag):\n        self.k = k\n        self.tag = tag\n' +
      '    def __lt__(self, other):\n        return self.k < other.k\n' +
      'ps = [P(i % 3, i) for i in range(40)]\n' +
      'print([p.tag for p in sorted(ps)][:14])\nprint([p.tag for p in sorted(ps, reverse=True)][:14])\n' +
      'print(sorted([(i % 2, i) for i in range(40)], key=lambda t: t[0])[:4])\n';
    expect(run(source, NAME)).toBe(
      '[0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39]\n' +
        '[2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35, 38, 1]\n[(0, 0), (0, 2), (0, 4), (0, 6)]\n',
    );
  });

  it('sortWithNaNsEnds (:98-103)', () => {
    // the comparison is not a total order: the Java library may refuse it, CPython does not
    const source =
      'inf = 1e308 * 10\nnan = inf - inf\nxs = []\nfor i in range(100):\n    xs.append(float(i % 7))\n    xs.append(nan)\n' +
      'print(len(sorted(xs)))\nxs.sort(reverse=True)\nprint(len(xs))\n';
    expect(run(source, NAME)).toBe('200\n200\n');
  });

  it('sortOfIncomparableValuesNamesTheTypesAsCPython (:106-110)', () => {
    const source =
      "for xs in [[1, 'a'], [2, 1, 'a', 3]]:\n    try:\n        sorted(xs)\n    except TypeError as e:\n        print(e)\n";
    const message = "'<' not supported between instances of 'str' and 'int'\n";
    expect(run(source, NAME)).toBe(message + message);
  });

  it('starAndDictUpdateErrors (:115-127)', () => {
    const source =
      'def f(*a):\n    return a\n' +
      'for g in [lambda: f(*5), lambda: f(*None), lambda: dict([1, 2]), lambda: dict([(1, 2, 3)])]:\n' +
      '    try:\n        g()\n    except Exception as e:\n        print(type(e).__name__, e)\n' +
      "print(f(*[1], *(2,), *'ab', *range(2), *{3: 4}))\nprint(dict([(1, 2), [3, 4], 'ab']))\n";
    expect(run(source, NAME)).toBe(
      'TypeError argument after * must be an iterable, not int\n' +
        'TypeError argument after * must be an iterable, not NoneType\n' +
        'TypeError cannot convert dictionary update sequence element #0 to a sequence\n' +
        'ValueError dictionary update sequence element #0 has length 3; 2 is required\n' +
        "(1, 2, 'a', 'b', 0, 1, 3)\n{1: 2, 3: 4, 'a': 'b'}\n",
    );
    expect(PyOps.isIterable(new PyList())).toBe(true);
    expect(PyOps.isIterable(PyTuple.EMPTY)).toBe(true);
    expect(PyOps.isIterable('')).toBe(true);
    expect(PyOps.isIterable(1)).toBe(false);
  });
});
