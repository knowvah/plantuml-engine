/** `!option svgIdPrefix`. @see src/core/svg-id-prefix.ts */
import { describe, expect, it } from 'vitest';
import { applyIdPrefix, computeIdPrefix } from '../../../src/core/svg-id-prefix.js';
import { getSeed } from '../../../src/core/klimt/drawing/svg/svg-seed.js';

describe('computeIdPrefix (SvgGraphics#computeIdPrefix)', () => {
  it('is undefined without the option', () => {
    expect(computeIdPrefix(undefined, 1n)).toBeUndefined();
  });

  it('derives the prefix from the seed when the option has no value', () => {
    expect(computeIdPrefix(' ', 42n)).toBe(`d${getSeed(42n)}-`);
  });

  it.each([
    ['a1', 'a1-'],
    [' a b/c ', 'a_b_c-'],
    ['1a', '_1a-'],
    ['-a', '_-a-'],
  ])('makes %j an XML name', (value, expected) => {
    expect(computeIdPrefix(value, 1n)).toBe(expected);
  });
});

describe('applyIdPrefix (PortableSvgDocument#isIdOrIdReference)', () => {
  it('returns the document as it is without a prefix', () => {
    expect(applyIdPrefix('<g id="a"/>', undefined)).toBe('<g id="a"/>');
  });

  it('prefixes ids, entity references and url(#) references', () => {
    const svg =
      '<svg><g id="ent1" data-entity-1="x" data-entity-2="y" data-entity-uid="z"/><rect fill="url(#g0)"/></svg>';
    expect(applyIdPrefix(svg, 'p-')).toBe(
      '<svg><g id="p-ent1" data-entity-1="p-x" data-entity-2="p-y" data-entity-uid="p-z"/><rect fill="url(#p-g0)"/></svg>',
    );
  });

  it('leaves user links, comments, text and an embedded image alone', () => {
    const svg = '<svg><!-- <g id="a"/> --><a href="#a">id="a"</a><svg><g id="a"/></svg><g id="b"/></svg>';
    expect(applyIdPrefix(svg, 'p-')).toBe(
      '<svg><!-- <g id="a"/> --><a href="#a">id="a"</a><svg><g id="a"/></svg><g id="p-b"/></svg>',
    );
  });
});
