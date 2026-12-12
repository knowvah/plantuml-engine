/**
 * `PythonMacros` (PythonMacros.java at b066ee08c): every case of `python-runner.expected.json` whose
 * group is `macro` or `color`, driven through `MiniRunner` (the interpreter, `emit`, `macro`,
 * `puml._text` and the colour module). The values are the jar's. `puml.error` and the diagram line
 * an error is reported on belong to `PythonRunner` (`PythonRunner.test.ts`).
 */
import { describe, expect, it } from 'vitest';
import { closingParentheses, closingParenthesis, splitArguments } from '../../../../src/core/tim/PythonMacros.js';
import { CASE_TIMEOUT_MS, ROWS, rowsOf, type Row } from './python-expected.js';
import { MiniRunner } from './python-mini-runner.js';

/** A step's answer in the shape `MiniRunner` gives, or undefined when it needs the real runner. */
function viaMini(row: Row): unknown[] | undefined {
  if (row.name.includes('puml.error')) return undefined;
  const mini = new MiniRunner();
  return row.steps.map((step) => {
    switch (step.kind) {
      case 'run':
        return mini.run(step.fields[0]!);
      case 'expand':
        return mini.expand(step.fields[0]!);
      case 'ismacro':
        return { ok: mini.macros.contains(step.fields[0]!) };
      case 'hasmacros':
        return { ok: !mini.macros.isEmpty() };
      default:
        throw new Error(`unexpected step ${step.kind}`);
    }
  });
}

/** What the jar gave, without the diagram line of an error. */
function withoutLine(results: Row['expected']['steps']): unknown[] {
  return results.map((r) => ('err' in r ? { err: r.err } : r));
}

describe.each(['macro', 'color'] as const)(
  'PythonMacros / PythonColorModule: group %s',
  { timeout: CASE_TIMEOUT_MS },
  (group) => {
    it.each(rowsOf(group).filter((r) => !r.name.includes('puml.error')))('$name', (row) => {
      expect(viaMini(row)).toEqual(withoutLine(row.expected.steps));
    });
  },
);

// PythonMacros.java:187-191: no '\n' is written while the accumulated text is still empty, so leading empty lines vanish.
describe('PythonMacros.call joins the lines a macro emitted', () => {
  it('drops the separator while the text is empty (leading empty lines)', () => {
    const mini = new MiniRunner();
    mini.run('@macro\ndef f():\n    emit("")\n    emit("")\n    emit("x")\n    emit("")\n    emit("y")');
    expect(mini.expand('<f()>')).toEqual({ ok: '<x\n\ny>' });
    expect(mini.emitted).toEqual([]);
  });
  it('keeps the lines emitted before the call', () => {
    const mini = new MiniRunner();
    mini.run('@macro\ndef g():\n    emit("a")\n    emit("b")\n    return 7');
    expect(mini.expand('[g()]')).toEqual({ ok: '[a\nb\n7]' });
  });
});

describe('PythonMacros.splitArguments (PythonMacros.java:201-224)', () => {
  it.each([
    ['', []],
    ['   ', []],
    ['a', ['a']],
    [' a , b ', ['a', 'b']],
    [',', ['', '']],
    ['"a,b", c', ['"a,b"', 'c']],
    ['f(1,2), g', ['f(1,2)', 'g']],
    ['"(", a, ")"', ['"("', 'a', '")"']],
    ['a, , b', ['a', '', 'b']],
  ])('%j', (inside, expected) => {
    expect(splitArguments(inside)).toEqual(expected);
  });
});

describe('PythonMacros.closingParenthesis (PythonMacros.java:247-264)', () => {
  it.each([
    ['f(a)', 1, 3],
    ['f(a(b)c) d)', 1, 7],
    ['f(")")', 1, 5],
    ['f("(")', 1, 5],
    ['f(a', 1, -1],
    ['f("x)', 1, -1],
    ['x(a) y(b)', 6, 8],
  ])('%j from %i', (text, open, expected) => {
    expect(closingParenthesis(text, open)).toBe(expected);
  });
});

// closingParentheses answers closingParenthesis for every "(" of a line in one pass (review S4).
describe('PythonMacros.closingParentheses', () => {
  /** Every index of a "(" in text, with what the upstream scan answers from it. */
  function upstream(text: string): Map<number, number> {
    const answers = new Map<number, number>();
    for (let i = 0; i < text.length; i++) if (text.charAt(i) === '(') answers.set(i, closingParenthesis(text, i));
    return answers;
  }
  function table(text: string): Map<number, number> {
    const closes = closingParentheses(text);
    const answers = new Map<number, number>();
    for (let i = 0; i < text.length; i++) if (text.charAt(i) === '(') answers.set(i, closes[i]!);
    return answers;
  }
  it.each(['m( m(x)', 'm( " m(x)', 'f(a(b)c) d)', 'f(")")', 'a"(b"c)d)', '((("))"))', ')))((('])('%j', (text) => {
    expect(table(text)).toEqual(upstream(text));
  });
  it('agrees with the upstream scan on every string over ( ) " x up to length 7', () => {
    const alphabet = ['(', ')', '"', 'x'];
    let mismatches = 0;
    const visit = (text: string): void => {
      if (JSON.stringify([...table(text)]) !== JSON.stringify([...upstream(text)])) mismatches++;
      if (text.length < 7) for (const ch of alphabet) visit(text + ch);
    };
    visit('');
    expect(mismatches).toBe(0);
  });
  it('keeps expand linear on a long line of unclosed macro calls', () => {
    const mini = new MiniRunner();
    mini.run('@macro\ndef m(x):\n    return x');
    const line = 'm('.repeat(100_000);
    const start = performance.now();
    expect(mini.expand(line)).toEqual({ ok: line });
    expect(performance.now() - start).toBeLessThan(2000);
  });
});

it('the cases file has every group', () => {
  expect(new Set(ROWS.map((r) => r.group))).toEqual(new Set(['color', 'hint', 'macro', 'runner', 'interpolate']));
});
