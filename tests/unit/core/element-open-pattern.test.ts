/** The opener patterns read lines of untrusted source: each case here took seconds before the overlaps were removed. */
import { describe, expect, it } from 'vitest';
import { ELEMENT_MULTILINE_OPEN_RE, STEREOTYPE_RUN_RE } from '../../../src/core/element-open-pattern.js';

/** Far above what a linear match needs, far below what the overlapping patterns took (1.5 s at 26 repeats, x4 per two). */
const LIMIT_MS = 500;

function timed<T>(run: () => T): { result: T; quick: boolean } {
  const start = performance.now();
  const result = run();
  return { result, quick: performance.now() - start < LIMIT_MS };
}

describe('ELEMENT_MULTILINE_OPEN_RE', () => {
  it.each([
    ['node a #red [', ' #red'],
    ['node a ##[dashed]blue [', undefined],
    ['node a #back:red;line:blue [', ' #back:red;line:blue'],
    ['node a <<s>> [[http://x]] ##red [x', ' <<s>> [[http://x]] ##red'],
  ])('%s: the decoration run', (line, run) => {
    expect(ELEMENT_MULTILINE_OPEN_RE.exec(line)?.[3]).toBe(run);
  });

  it('refuses a run of colours that no `[` closes in linear time', () => {
    const { result, quick } = timed(() => ELEMENT_MULTILINE_OPEN_RE.exec(`node a ${'#a'.repeat(200)} !`));
    expect({ result, quick }).toEqual({ result: null, quick: true });
  });
});

describe('STEREOTYPE_RUN_RE', () => {
  it('takes every stereotype of the run, spaces inside the guillemets included', () => {
    expect(STEREOTYPE_RUN_RE.exec(' << a >> <<b>>> #red')?.[0]).toBe('<< a >> <<b>>> ');
  });

  it('refuses an unclosed `<<` before many spaces in time', () => {
    const { result, quick } = timed(() => STEREOTYPE_RUN_RE.exec(`[[<<${' '.repeat(5000)}]]`));
    expect({ result, quick }).toEqual({ result: null, quick: true });
  });
});
