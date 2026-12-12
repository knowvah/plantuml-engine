/**
 * Port of `PyStrProducersTest` (4 `@Test`s, `src/test/java/sanskrit/PyStrProducersTest.java:28-69` at b066ee08c):
 * the str of a program are PyStr; the functions of the host are given bare strings.
 */
import { describe, expect, it } from 'vitest';
import type { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { PyModule } from '../../../../src/core/sanskrit/PyModule.js';
import { PyStr } from '../../../../src/core/sanskrit/PyStr.js';
import { collecting, silent } from '../../../helpers/sanskrit-run.js';

/** `global` (:15-20): the value of the global `name` after running `source`. */
function global(source: string, name: string): unknown {
  const interp = silent();
  interp.run(source, 'producers.py');
  return interp.globals.get(name);
}

/** `assertStr` (:22-26). */
function assertStr(source: string, name: string, expected: string): void {
  const v = global(source, name);
  expect(v, `${name} is ${typeof v}`).toBeInstanceOf(PyStr);
  expect(String(v)).toBe(expected);
}

describe('PyStrProducersTest', () => {
  it('literalsAndOperations (:29-37)', () => {
    assertStr("x = 'abc'\n", 'x', 'abc');
    assertStr("x = 'a' + 'b'\n", 'x', 'ab');
    assertStr("x = 'ab' * 2\n", 'x', 'abab');
    assertStr("x = 'a😀b'[1]\n", 'x', '😀');
    assertStr("x = 'abc'.upper()\n", 'x', 'ABC');
    assertStr("x = f'{1}-{2!r}'\n", 'x', '1-2');
    assertStr("x = '%d' % 5\n", 'x', '5');
  });

  it('builtinsAndNames (:40-48)', () => {
    assertStr('x = str(12)\n', 'x', '12');
    assertStr("x = repr('a')\n", 'x', "'a'");
    assertStr('x = chr(65)\n', 'x', 'A');
    assertStr('x = hex(255)\n', 'x', '0xff');
    assertStr('def f():\n    pass\nx = f.__name__\n', 'x', 'f');
    assertStr('class C:\n    pass\nx = C.__name__\n', 'x', 'C');
    assertStr('x = __name__\n', 'x', '__main__');
  });

  it('elementsOfAList (:51-56)', () => {
    expect((global("x = 'a,b'.split(',')\n", 'x') as PyList).items[0]).toBeInstanceOf(PyStr);
    expect((global("x = list('ab')\n", 'x') as PyList).items[1]).toBeInstanceOf(PyStr);
  });

  it('theFunctionsOfTheHostAreGivenStrings (:59-69)', () => {
    const { interp, text } = collecting();
    const m = new PyModule('host');
    m.put('kind', (_inter, a) => (typeof a[0] === 'string' ? 'String' : 'other'));
    m.putString('name', 'value');
    interp.setGlobal('host', m);
    interp.run("print(host.kind('x'), host.kind('x' + 'y'), host.name, host.name == 'value')\n", 'host.py');
    expect(text()).toBe('String String value True\n');
    expect(interp.globals.get('__name__')).toBeInstanceOf(PyStr);
  });
});
