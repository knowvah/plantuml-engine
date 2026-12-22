import { describe, expect, it } from 'vitest';

import {
  DOCUMENT_START,
  firstPageAssignments,
  firstPageOf,
  pageAfter,
} from '../../../src/core/preprocessor-first-page.js';
import type { PreprocessorResult } from '../../../src/core/preprocessor.js';

const assignment = (
  key: string,
  value: string,
  position: number,
): PreprocessorResult['skinparamAssignments'] extends readonly (infer A)[] | undefined ? A : never => ({
  key,
  value,
  position,
  order: position,
});

const preprocessed = (lines: readonly string[], positions: readonly number[]): PreprocessorResult => ({
  lines,
  linePositions: positions,
  theme: null,
  styles: ['early', 'late'],
  stylePositions: [1, 9],
  skinparam: new Map([
    ['a', '2'],
    ['b', '3'],
  ]),
  skinparamAssignments: [assignment('a', '1', 2), assignment('a', '2', 3), assignment('b', '3', 8)],
  // As the collector builds it: a key's order is its last assignment's (`preprocessor-collector.ts:409-413`).
  declarationOrder: {
    skinparam: new Map([
      ['a', 3],
      ['b', 8],
    ]),
    styles: [1, 4],
  },
});

describe('firstPageOf (CommandNewpage.java:68-73)', () => {
  it('drops what follows the first newpage, last value of the first page winning', () => {
    const page = firstPageOf(preprocessed(['x', ' NewPage ', 'y'], [4, 6, 7]));
    expect([...page.skinparam]).toEqual([['a', '2']]);
    expect(page.styles).toEqual(['early']);
    expect(page.stylePositions).toEqual([1]);
    expect(page.declarationOrder?.styles).toEqual([1]);
    expect([...(page.declarationOrder?.skinparam ?? [])]).toEqual([['a', 3]]);
  });

  it("a key a later page reassigns keeps its last first-page order, not the later page's", () => {
    const source: PreprocessorResult = {
      ...preprocessed(['x', 'newpage', 'y'], [4, 6, 7]),
      skinparamAssignments: [assignment('a', '1', 2), assignment('a', '2', 8)],
      declarationOrder: { skinparam: new Map([['a', 8]]), styles: [1, 4] },
    };
    expect([...(firstPageOf(source).declarationOrder?.skinparam ?? [])]).toEqual([['a', 2]]);
  });

  it('returns the same object when no newpage or nothing follows it', () => {
    const none = preprocessed(['x'], [4]);
    expect(firstPageOf(none)).toBe(none);
    const last = preprocessed(['x', 'newpage'], [4, 20]);
    expect(firstPageOf(last)).toBe(last);
  });

  it('filters assignments alone for a warning source', () => {
    const all = [assignment('handwritten', 'true', 2), assignment('padding', '1', 8)];
    expect(firstPageAssignments(all, ['newpage'], [6]).map((a) => a.key)).toEqual(['handwritten']);
    expect(firstPageAssignments(all, ['x'], [6])).toBe(all);
    expect(firstPageAssignments(all, ['newpage'], undefined)).toBe(all);
  });
});

describe('pageAfter (csq T2, CommandNewpage.java:80-88)', () => {
  const source = preprocessed(['x', 'newpage', 'y', 'newpage', 'z'], [0, 4, 6, 9, 10]);

  it('a later page holds only what stands between its newpage and the next', () => {
    const middle = pageAfter(source, 4);
    expect([[...middle.skinparam], middle.styles]).toEqual([[['b', '3']], []]);
    const last = pageAfter({ ...source, stylePositions: [1, 11] }, 9);
    expect([[...last.skinparam], last.styles]).toEqual([[], ['late']]);
  });

  it('a declaration with no position belongs to the first page alone', () => {
    const unlocated = { ...source, stylePositions: [undefined, 5] };
    expect(pageAfter(unlocated, DOCUMENT_START).styles).toEqual(['early']);
    expect(pageAfter(unlocated, 4).styles).toEqual(['late']);
  });
});

describe('the skin line of a page (CommandNewpage.java:84-88, TitledDiagram.java:180)', () => {
  const located = (...directives: readonly (readonly [string, number])[]): PreprocessorResult => ({
    ...preprocessed(['x', 'newpage', 'y'], [0, 6, 7]),
    skin: directives.at(-1)![0],
    skinDirectives: directives.map(([name, position]) => ({ name, position })),
  });

  it('a skin after newpage leaves the first page alone and styles the second', () => {
    const source = located(['rose', 7]);
    expect(firstPageOf(source).skin).toBeUndefined();
    expect(pageAfter(source, 6).skin).toBe('rose');
  });

  it('the last skin of each page wins', () => {
    const source = located(['rose', 1], ['plantuml', 2], ['debug', 8]);
    expect([firstPageOf(source).skin, pageAfter(source, 6).skin]).toEqual(['plantuml', 'debug']);
  });

  it('a skin with no located directive is the first page`s', () => {
    const source: PreprocessorResult = { ...preprocessed(['x', 'newpage', 'y'], [0, 6, 7]), skin: 'rose' };
    expect([firstPageOf(source).skin, pageAfter(source, 6).skin]).toEqual(['rose', undefined]);
  });

  it('a newpage line inside a note opens no page', () => {
    const lines = ['class A', 'note as N', 'newpage', 'end note', 'class B'];
    const source = preprocessed(lines, [0, 4, 5, 6, 7]);
    expect(firstPageOf(source)).toBe(source);
  });
});
