/**
 * Port of `PyScriptsTest` (`src/test/java/sanskrit/PyScriptsTest.java` at b066ee08c): 1 `@TestFactory` + 5 `@Test`s.
 * The factory (`scriptsMatchCPython`, :50-70) is `scripts.ratchet.test.ts` (one dynamic case per script, with the
 * shrink-only expected-failure list); this file holds the five plain tests, :72-109.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PySyntaxError } from '../../../../src/core/sanskrit/PySyntaxError.js';
import { SCRIPTS_DIR } from '../../../helpers/python-fixtures.js';
import { pyFixtureFile } from '../../../helpers/sanskrit-cases.js';
import { run, silent, thrown } from '../../../helpers/sanskrit-run.js';

describe('PyScriptsTest', () => {
  it('integerOverflowRaisesOverflowError (:72-75): deviations/int_overflow.py runs to its end', () => {
    // upstream's read() normalises CRLF to LF (:34-36)
    const source = readFileSync(pyFixtureFile(`${SCRIPTS_DIR}/deviations/int_overflow.py`), 'utf8').replace(
      /\r\n/g,
      '\n',
    );
    // the script asserts internally (OverflowError on every int32 overflow) and prints nothing
    expect(run(source, 'int_overflow.py')).toBe('');
  });

  it('callDepthIsLimitedAndCatchable (:77-85)', () => {
    const source = "def f(n):\n    return f(n + 1)\ntry:\n    f(0)\nexcept RecursionError:\n    print('caught')\n";
    expect(run(source, 'recursion')).toBe('caught\n');
    const interp = silent();
    interp.setMaxDepth(50);
    expect(thrown(() => interp.run('def f():\n    f()\nf()\n', 'deep'))).toBeInstanceOf(PyError);
  });

  it('uncaughtErrorReportsTypeAndLine (:87-92)', () => {
    const e = thrown(() => run('x = 1\nprint(x)\n1 / 0\n', 'prog.py')) as PyError;
    expect(e).toBeInstanceOf(PyError);
    expect(e.typeName()).toBe('ZeroDivisionError');
    expect(e.message).toContain('line 3');
  });

  it('syntaxErrorsAreReported (:94-103)', () => {
    const sources = [
      'def f(:\n',
      'return 1\n',
      'break\n',
      'def f(a, a):\n    pass\n',
      'def f():\n    x = 1\n    global x\n',
      'def f():\n    nonlocal y\n',
      'x = 4294967296\n',
    ];
    for (const source of sources)
      expect(
        thrown(() => run(source, 'bad')),
        source,
      ).toBeInstanceOf(PySyntaxError);
  });

  it('disassemblerListsTheCode (:105-109)', () => {
    const d = Interp.compile('def f(a):\n    return a + 1\nprint(f(2))\n', 'd').disassemble();
    expect(d).toContain('MAKE_FUNCTION');
    expect(d).toContain('BINARY_OP');
    expect(d).toContain('RETURN');
  });
});
