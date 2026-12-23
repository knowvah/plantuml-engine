/** `CommandNewpage` hands `dpi` on to the new page and nothing else (`descdiagram/command/CommandNewpage.java:83-92`). */
import { describe, expect, it } from 'vitest';

import { laterPage } from '../../../src/core/later-pages.js';
import { DOCUMENT_START } from '../../../src/core/preprocessor-first-page.js';
import type { PreprocessorResult, SkinparamAssignment } from '../../../src/core/preprocessor.js';

const LINES = ['class A', 'newpage', 'class B', 'newpage', 'class C'];
const SECOND_PAGE = 1;
const THIRD_PAGE = 3;

const skinparam = (key: string, value: string, position: number): SkinparamAssignment => ({
  key,
  value,
  position,
  order: position,
  form: 'line',
});

function documentWith(...assignments: SkinparamAssignment[]): PreprocessorResult {
  return {
    lines: LINES,
    linePositions: LINES.map((_, i) => i),
    styles: [],
    stylePositions: [],
    theme: 'cerulean',
    skinparam: new Map(assignments.map((a) => [a.key, a.value])),
    skinparamAssignments: assignments,
  };
}

const pageSkinparams = (document: PreprocessorResult, start: number): unknown =>
  Object.fromEntries(laterPage(document, start).skinparam);

describe('laterPage', () => {
  it('is the document itself at its start', () => {
    const document = documentWith(skinparam('dpi', '150', 0));
    expect(laterPage(document, DOCUMENT_START)).toBe(document);
  });

  it('hands on the dpi of an earlier page, and none of its other declarations, theme included', () => {
    const document = documentWith(skinparam('backgroundColor', 'red', 0), skinparam('DPI', '150', 0));
    expect(pageSkinparams(document, SECOND_PAGE)).toEqual({ DPI: '150' });
    expect(laterPage(document, SECOND_PAGE).theme).toBeNull();
  });

  it('hands on the last one set before the page, each page having handed on its own', () => {
    const document = documentWith(skinparam('dpi', '150', 0), skinparam('dpi', '200', 2));
    expect(pageSkinparams(document, THIRD_PAGE)).toEqual({ dpi: '200' });
  });

  it('lets the page set its own, which comes after', () => {
    const document = documentWith(skinparam('dpi', '150', 0), skinparam('dpi', '200', 2));
    const page = laterPage(document, SECOND_PAGE);
    expect(Object.fromEntries(page.skinparam)).toEqual({ dpi: '200' });
    expect(page.skinparamAssignments?.map((a) => a.value)).toEqual(['150', '200']);
  });

  // `!theme` sets one with no position of its own: it stands on the first page.
  it('hands on a dpi that has no position', () => {
    const placeless = { ...skinparam('dpi', '150', 0), position: undefined };
    expect(pageSkinparams(documentWith(placeless), SECOND_PAGE)).toEqual({ dpi: '150' });
  });

  it('keeps the declarations of a document that lists no assignments, and drops its theme', () => {
    const { skinparamAssignments: _none, ...unlisted } = documentWith(skinparam('dpi', '150', 0));
    expect(laterPage(unlisted, SECOND_PAGE)).toEqual({ ...unlisted, theme: null });
  });

  it('hands nothing on when no page set one', () => {
    expect(pageSkinparams(documentWith(skinparam('backgroundColor', 'red', 2)), THIRD_PAGE)).toEqual({});
  });
});
