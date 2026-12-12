import { describe, expect, it } from 'vitest';
import { LineCounter } from '../../../../src/core/sanskrit/PyParser-strings.js';
import { PyParser } from '../../../../src/core/sanskrit/PyParser.js';
import { PySyntaxError } from '../../../../src/core/sanskrit/PySyntaxError.js';

/** The line, column and message of the syntax error a source raises. */
function errorOf(source: string): string {
  try {
    PyParser.parse(source);
  } catch (e) {
    if (e instanceof PySyntaxError) return `${e.message} | ${e.line}:${e.col}`;
    throw e;
  }
  return 'OK';
}

describe('f-string field lines (PyParser.java:1365-1372, counted incrementally)', () => {
  it('reports the line of a bad third field of a multi-line triple-quoted f-string', () => {
    expect(errorOf('x = f"""a\n{1}\nb\n{2}\n\n{3 +}\n"""\n')).toBe("invalid syntax near ')' (line 7, column 1) | 7:0");
  });

  it('reports the line of a bad field inside a format spec', () => {
    expect(errorOf('x = f"""a\n{1}\n{2:\n{3}\n:{4 +}}\n"""\n')).toBe(
      "invalid syntax near ')' (line 6, column 1) | 6:0",
    );
  });

  it('parses a good f-string with fields on later lines', () => {
    expect(errorOf('x = f"""a\n{1}\n{2:\n{3}\n:{4}}\n{5}"""\n')).toBe('OK');
  });
});

describe('LineCounter', () => {
  it('counts the line feeds before each index', () => {
    const c = new LineCounter('a\nb\n\nc');
    expect([c.before(0), c.before(2), c.before(3), c.before(4), c.before(6)]).toEqual([0, 1, 1, 2, 3]);
  });

  it('stays linear however many fields of a body ask', () => {
    // 200000 fields: a rescan from 0 for each (Java's newlines) would look at 8e10 chars
    const body = '{1}\n'.repeat(200_000);
    const c = new LineCounter(body);
    const start = performance.now();
    let last = 0;
    for (let i = 0; i < body.length; i += 4) last = c.before(i);
    expect(last).toBe(199_999);
    expect(performance.now() - start).toBeLessThan(1000);
  });

  it('restarts when asked for an earlier index', () => {
    const c = new LineCounter('a\nb\nc');
    expect([c.before(5), c.before(2), c.before(5)]).toEqual([2, 1, 2]);
  });
});
