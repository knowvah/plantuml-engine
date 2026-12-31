/** What the two standing rulings accept, and what they do not (#136). */
import { describe, expect, it } from 'vitest';
import { formulaDiffs, isFormulaSource, isPlacedSize } from '../../oracle/svg-conformance/accepted-structure.js';

const BOX = '<rect fill="#F1F1F1" height="40" width="90" x="1" y="2"/>';
const TEXT = '<text fill="#000" font-size="12" textLength="20" x="3" y="4">sum</text>';
const EDGE = '<path d="M1,1 L2,2" fill="none" style="stroke:#181818"/>';
const GLYPHS = '<path d="M5,5 Z" fill="#000"/><path d="M6,6 Z" fill="#000"/>';
const IMAGE = '<image height="9" width="9" x="0" y="0" xlink:href="data:image/svg+xml;base64,AA"/>';
const READING = { version: '0.2.0', scaled: false };
const svg = (...parts: string[]): string =>
  `<svg xmlns:xlink="http://www.w3.org/1999/xlink" height="1" width="1"><g>${parts.join('')}</g></svg>`;

describe('formulaDiffs', () => {
  it('accepts an image of KaTeX for the glyphs of JLaTeXMath, and the sizes and places that follow', () => {
    const jar = svg(BOX, TEXT, GLYPHS, EDGE);
    const ours = svg(BOX.replace('"40"', '"44"'), TEXT.replace('x="3"', 'x="5"'), IMAGE, EDGE.replace('M1,1', 'M3,3'));
    expect(formulaDiffs(ours, jar)).toEqual([]);
  });

  it('reads the version of the one and of the other as the same', () => {
    const line = (version: string): string => `<text textLength="${version.length}">Version ${version}</text>`;
    expect(formulaDiffs(svg(line('0.2.0'), IMAGE), svg(line('$version$'), GLYPHS), READING)).toEqual([]);
  });

  it('leaves out the sizes of a page that is scaled to fit, and only there', () => {
    const [ours, jar] = [svg(BOX.replace('x="1"', 'rx="5.4"'), IMAGE), svg(BOX.replace('x="1"', 'rx="6.1"'), GLYPHS)];
    expect(formulaDiffs(ours, jar, { ...READING, scaled: true })).toEqual([]);
    expect(formulaDiffs(ours, jar, READING)).toHaveLength(1);
  });

  it.each([
    ['another text', svg(BOX, TEXT.replace('sum', 'total'), IMAGE, EDGE)],
    ['another colour', svg(BOX.replace('F1F1F1', 'FFFFFF'), TEXT, IMAGE, EDGE)],
    ['a box too few', svg(TEXT, IMAGE, EDGE)],
    ['a line that the jar does not draw', svg(BOX, TEXT, IMAGE, EDGE, EDGE.replace('181818', 'FF0000'))],
    ['a line too few', svg(BOX, TEXT, IMAGE)],
    ['no image at all', svg(BOX, TEXT, EDGE)],
  ])('does not accept %s', (_name, ours) => {
    expect(formulaDiffs(ours, svg(BOX, TEXT, GLYPHS, EDGE))).not.toEqual([]);
  });
});

describe('isFormulaSource', () => {
  it.each(['@startmath\nx\n@endmath', '@startlatex\nx\n@endlatex', 'A -> B: <math>x</math>', 'note: <latex>x</latex>'])(
    'finds %j',
    (source) => {
      expect(isFormulaSource(source)).toBe(true);
    },
  );

  it('is not fooled by the word', () => {
    expect(isFormulaSource('A -> B: math')).toBe(false);
  });
});

describe('isPlacedSize', () => {
  const GIT = '@startgit\n* a\n@endgit';
  const PRAGMA = '@startuml\n!pragma layout smetana\nrectangle a\n@enduml';
  const cluster = '<svg><g><g class="cluster"><rect/></g><g class="entity"><rect/></g></g></svg>';

  it('accepts the size of a commit box, which the engine decides (SmetanaForGit.java:129-134)', () => {
    expect(isPlacedSize('svg/g[1]/rect[3]/@height', GIT, '<svg/>')).toBe(true);
    expect(isPlacedSize('svg/g[1]/rect[3]/@fill', GIT, '<svg/>')).toBe(false);
    expect(isPlacedSize('svg/g[1]/text[3]/@textLength', GIT, '<svg/>')).toBe(false);
  });

  it('accepts the size of a cluster, and not of an element', () => {
    expect(isPlacedSize('svg/g[1]/g[1]/rect[1]/@height', PRAGMA, cluster)).toBe(true);
    expect(isPlacedSize('svg/g[1]/g[2]/rect[1]/@height', PRAGMA, cluster)).toBe(false);
  });

  it('accepts the size of the background, and not of a first box', () => {
    const json = '@startjson\n1\n@endjson';
    const page = '<svg><g><rect fill="#FFF" height="9" width="9" x="0" y="0"/></g></svg>';
    expect(isPlacedSize('svg/g[1]/rect[1]/@width', json, page)).toBe(true);
    expect(isPlacedSize('svg/g[1]/rect[1]/@width', json, page.replace('x="0"', 'x="5"'))).toBe(false);
    expect(isPlacedSize('svg/g[1]/rect[2]/@width', json, page)).toBe(false);
  });
});
