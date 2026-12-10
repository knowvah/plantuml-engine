/**
 * Port of `PyClassTest` (7 `@Test`s, `src/test/java/sanskrit/PyClassTest.java:24-90` at b066ee08c): the
 * documented deviations of the class support.
 */
import { describe, expect, it } from 'vitest';
import { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { collecting, run, silent, thrown } from '../../../helpers/sanskrit-run.js';

describe('PyClassTest', () => {
  it('builtinTypesOtherThanObjectAndExceptionsCannotBeSubclassed (:25-29)', () => {
    const e = thrown(() => run('class L(list):\n    pass\n', 'classes.py')) as PyError;
    expect(e).toBeInstanceOf(PyError);
    expect(e.typeName()).toBe('TypeError');
    expect(run("class O(object):\n    pass\nclass E(KeyError):\n    pass\nprint('ok')\n", 'classes.py')).toBe('ok\n');
  });

  it('reprOfAnInstanceHasNoAddress (:32-37)', () => {
    const source =
      'class A:\n    def f(self):\n        pass\na = A()\nprint(repr(a))\nprint(a.f)\nprint(A)\n' +
      'def g():\n    class B:\n        pass\n    return B()\nprint(g())\n';
    expect(run(source, 'classes.py')).toBe(
      "<__main__.A object>\n<bound method A.f of <__main__.A object>>\n<class '__main__.A'>\n" +
        '<__main__.g.<locals>.B object>\n',
    );
  });

  it('classesKnowTheModuleTheyAreDefinedIn (:40-49)', () => {
    // a module has its own globals, whose __name__ is the name of the module
    const { interp, text } = collecting();
    interp.globals.set('__name__', 'palette');
    interp.run(
      'class Box:\n    class Inner:\n        pass\nprint(Box, Box.__module__, Box().__module__)\n' +
        'print(Box(), Box.Inner)\n',
      'palette',
    );
    expect(text()).toBe("<class 'palette.Box'> palette palette\n<palette.Box object> <class 'palette.Box.Inner'>\n");
  });

  it('errorReportsQualifyTheClassOfAModuleOnly (:52-66)', () => {
    // as CPython's traceback: "palette.Err: m", but "Err: m" in the main script
    const interp: Interp = silent();
    interp.globals.set('__name__', 'palette');
    let e = thrown(() => interp.run("class Err(ValueError):\n    pass\nraise Err('m')\n", 'palette')) as PyError;
    expect(e).toBeInstanceOf(PyError);
    expect(e.typeName()).toBe('palette.Err');
    expect(e.message.endsWith('\npalette.Err: m'), e.message).toBe(true);
    e = thrown(() =>
      run("class A:\n    class Err(Exception):\n        pass\nraise A.Err('m')\n", 'classes.py'),
    ) as PyError;
    expect(e.typeName()).toBe('A.Err');
    e = thrown(() => run("raise KeyError('k')\n", 'classes.py')) as PyError;
    expect(e.typeName()).toBe('KeyError');
  });

  it('errorInAMethodReportsItsLine (:69-74)', () => {
    const e = thrown(() => run('class A:\n    def f(self):\n        return 1 / 0\nA().f()\n', 'classes.py')) as PyError;
    expect(e.typeName()).toBe('ZeroDivisionError');
    expect(e.message).toContain('line 3, in f');
  });

  it('methodCallsAreCountedAndBounded (:77-84)', () => {
    const interp = silent();
    interp.setMaxDepth(50);
    const e = thrown(() =>
      interp.run('class A:\n    def f(self):\n        return self.f()\nA().f()\n', 'deep'),
    ) as PyError;
    expect(e.typeName()).toBe('RecursionError');
  });

  it('disassemblerShowsTheClassMachinery (:87-90)', () => {
    const d = Interp.compile('class A:\n    def __init__(self):\n        self.x = 1\n', 'd').disassemble();
    expect(d).toContain('__build_class__');
    expect(d).toContain('STORE_ATTR');
    expect(d).toContain('BUILD_DICT');
  });
});
