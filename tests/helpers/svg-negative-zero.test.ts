/**
 * `negativeZeros` contract (nzn T2, D3): a `-0` token in a numeric attribute is found; text, comments, user-text
 * attributes and longer numbers are not.
 */
import { describe, it, expect } from 'vitest';

import { negativeZeroRows, negativeZeros } from './svg-negative-zero.js';

/** D3's list, spelled out here so that a typo or a dropped name in the helper fails a row. */
const SCANNED = [
  ...['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'dx', 'dy', 'width', 'height'],
  ...['points', 'd', 'viewBox', 'transform', 'textLength', 'offset'],
];

describe('negativeZeros', () => {
  it.each([
    ['<polygon points="1,2,-0,270"/>', ['polygon/@points=-0']],
    ['<path d="M-0,5 L1,-0"/>', ['path/@d=-0', 'path/@d=-0']],
    ['<rect x="-0"/>', ['rect/@x=-0']],
    ['<text y="-0.000">a</text>', ['text/@y=-0.000']],
    ['<g transform="rotate(-0 1 2)">', ['g/@transform=-0']],
    ['<rect fill="none" height="1" x="-0." y="3"/>', ['rect/@x=-0.']],
    ['<svg viewBox="0 -0 -0 5">', ['svg/@viewBox=-0', 'svg/@viewBox=-0']],
    ['<rect\n  fill="none"\n  x="-0"\n/>', ['rect/@x=-0']],
  ])('finds the token in %s', (svg, expected) => {
    expect(negativeZeros(svg)).toEqual(expected);
  });

  it.each(SCANNED)('scans the attribute %s', (name) => {
    expect(negativeZeros(`<a ${name}="-0"/>`)).toEqual([`a/@${name}=-0`]);
  });

  it('lists every token in document order, repeats included', () => {
    expect(negativeZeros('<svg><rect y="-0" x="-0"/><line x1="1" y2="-0"/><rect x="-0"/></svg>')).toEqual([
      'rect/@y=-0',
      'rect/@x=-0',
      'line/@y2=-0',
      'rect/@x=-0',
    ]);
  });

  it.each([
    '<rect x="-0.5"/>',
    '<rect x="-10"/>',
    '<rect y="0"/>',
    '<path d="M10,-0.25"/>',
    '<text x="1">-0</text>',
    '<text x="1">set x="-0" here</text>',
    '<!-- x="-0" -->',
    '<g id="a-0"/>',
    '<a title="-0"/>',
    '<g data-qualified-name="-0"/>',
    '<g data-x="-0"/>',
    '<a href="x-0"/>',
    '<path style="stroke-width:-0;"/>',
    '<path stroke-width="-0"/>',
  ])('finds nothing in %s', (svg) => {
    expect(negativeZeros(svg)).toEqual([]);
  });
});

// Each of these does hold a negative zero. Neither the jar nor the port prints such markup, so the scanner does not read
// it; the header of `svg-negative-zero.ts` has the measurement.
describe('negativeZeros: markup no printer writes', () => {
  it.each([
    ['a path number with no separator before it', '<path d="M10-0"/>'],
    ['a single-quoted attribute', "<rect x='-0'/>"],
    ['a tag with a single-quoted attribute beside it', `<rect x="-0" y='1'/>`],
    ['a tag with a valueless attribute', '<rect hidden x="-0"/>'],
  ])('does not read %s', (_name, svg) => {
    expect(negativeZeros(svg)).toEqual([]);
  });
});

describe('negativeZeroRows', () => {
  it('names each fixture that has a token, with all of its tokens, and no other', () => {
    const measured = new Map([
      ['goldens:b/one', { negativeZeros: ['rect/@x=-0', 'polygon/@points=-0'] }],
      ['goldens:b/two', { negativeZeros: [] }],
      ['dot-cache:a/three', { negativeZeros: ['path/@d=-0'] }],
    ]);
    expect(negativeZeroRows(measured)).toEqual([
      'goldens:b/one: rect/@x=-0 polygon/@points=-0',
      'dot-cache:a/three: path/@d=-0',
    ]);
  });

  it('is empty when nothing was measured', () => {
    expect(negativeZeroRows([])).toEqual([]);
  });
});
