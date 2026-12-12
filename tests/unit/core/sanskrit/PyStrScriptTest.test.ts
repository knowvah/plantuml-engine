/**
 * Port of `PyStrScriptTest` (9 `@Test`s, `src/test/java/sanskrit/PyStrScriptTest.java:32-86` at b066ee08c): the
 * same program run twice, with its str globals as bare strings and then as PyStr; the output must be the same.
 */
import { describe, expect, it } from 'vitest';
import { PyStr } from '../../../../src/core/sanskrit/PyStr.js';
import { collecting } from '../../../helpers/sanskrit-run.js';

/** `GLOBALS` (:15-16). */
const GLOBALS: readonly (readonly [string, string])[] = [
  ['n', '42'],
  ['f', '1.5'],
  ['e', '😀b'],
  ['sep', '-'],
  ['end', '!\n'],
  ['spec', '>4'],
  ['j', '{"a": [1, "x"]}'],
  ['k', 'key'],
  ['b2', 'ff'],
];

/** `run` (:18-25). */
function run(source: string, objects: boolean): string {
  const { interp, text } = collecting();
  for (const [name, value] of GLOBALS) interp.setGlobal(name, objects ? PyStr.of(value) : value);
  interp.run(source, 'pystr.py');
  return text();
}

/** `same` (:27-30). */
function same(source: string, expected: string): void {
  expect(run(source, false), 'with Strings').toBe(expected);
  expect(run(source, true), 'with PyStr').toBe(expected);
}

describe('PyStrScriptTest', () => {
  it('conversions (:33-35)', () => {
    same("print(int(n) + 1, float(f) * 2, int(b2, 16), ord(e[0]), ord('a'))\n", '43 3.0 255 128512 97\n');
  });

  it('sequenceOperations (:38-42)', () => {
    same(
      'print(len(e), e[0], e[1], e[::-1], list(reversed(e)))\n' +
        "print(e + k, e * 2, k == 'key', 'key' == k, sorted([k, 'abc']), 'ke' in k)\n",
      "2 😀 b b😀 ['b', '😀']\n😀bkey 😀b😀b True True ['abc', 'key'] True\n",
    );
  });

  it('printWithSeparatorAndEnd (:45-47)', () => {
    same("for c in e:\n    print(c, end=sep)\nprint('x', 'y', sep=sep, end=end)\n", '😀-b-x-y!\n');
  });

  it('formats (:50-54)', () => {
    same(
      "print(format(5, spec) + '|', f'{e}:{k!r}', '%s/%s' % (e, k), '{}'.format(e), '{:>4}'.format(k))\n" +
        "print(format(k, '.2'), '%c' % e[0], '%5s|' % k)\n",
      "   5| 😀b:'key' 😀b/key 😀b  key\nke 😀   key|\n",
    );
  });

  it('dictsAndKeywords (:57-60)', () => {
    same(
      "d = {}\nd[k] = 1\nprint(d['key'], k in d, d)\n" +
        'def g(**kw):\n    return kw\nprint(g(**d))\n' +
        "d2 = {'key': 5}\nprint(d2[k], d2.get(k))\n",
      "1 True {'key': 1}\n{'key': 1}\n5 5\n",
    );
  });

  it('classesAndStrMethods (:63-66)', () => {
    same(
      "class C:\n    pass\nprint(C.__module__, k.upper(), ','.join([k, e]), e.split('b'))\n",
      "__main__ KEY key,😀b ['😀', '']\n",
    );
  });

  it('json (:69-72)', () => {
    same(
      'import json\nprint(json.loads(j), json.dumps(k), json.dumps({k: [e]}))\n',
      '{\'a\': [1, \'x\']} "key" {"key": ["\\ud83d\\ude00b"]}\n',
    );
  });

  it('unpacking (:75-78)', () => {
    same('print(*e)\nprint(list(e), tuple(k))\nx, y = e\nprint(x, y)\n', "😀 b\n['😀', 'b'] ('k', 'e', 'y')\n😀 b\n");
  });

  it('sumOfStrsIsRefused (:81-86)', () => {
    for (const objects of [false, true]) {
      const out = run("try:\n    sum(['a'], k)\nexcept TypeError as x:\n    print('refused')\n", objects);
      expect(out.startsWith('refused'), out).toBe(true);
    }
  });
});
