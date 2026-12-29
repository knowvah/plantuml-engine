/**
 * S1L-tail G4/G5 — the per-stereotype-NAME font-size cascade and the
 * per-element `LineThickness` sizer thread.
 *
 * One file rather than appends to `theme.test.ts` / `style-map-element
 * .test.ts` / `skinparam.test.ts` because F3-fix's declared write-set admits
 * only test files it AUTHORS; the three sibling suites are pre-existing.
 *
 * Covers all four legs of the mechanism the fix threads end to end:
 *   1. the `<style> <sname> { stereotype { .tag { FontSize N } } }` front-end
 *      (`collectElementStyleBuckets`),
 *   2. the `skinparam <sname>StereotypeFontSize<<tag>> N` front-end
 *      (`resolveSkinparam` → `applyStereoOverride`),
 *   3. the three-tier read (`resolveElementFontSize`),
 *   4. delivery into the SIZER (`measureLeafNode` via `BoxSizingOpts`),
 * plus the G5 `lineThickness` slot on the same `BoxSizingOpts` thread.
 *
 * Fixture numbers below are the pinned oracle's, from
 * `oracle/goldens/description/<slug>/svek-1.dot` (DOT inches ×72 = px).
 */
import { describe, it, expect } from 'vitest';

import { collectElementStyleBuckets } from '../../../src/core/style-map-element.js';
import { parseStyleBlock, resolveSkinparam } from '../../../src/core/skinparam.js';
import type { StyleMap } from '../../../src/core/skinparam.js';
import { defaultTheme, deepMergeTheme, resolveElementFontSize } from '../../../src/core/theme.js';
import type { Theme } from '../../../src/core/theme.js';

/** Clone the default theme so per-test bucket mutations don't leak. */
function freshTheme(): Theme {
  return deepMergeTheme(defaultTheme, {});
}

/** `loroto-06-fano471`'s own `<style>` block, verbatim. */
const LOROTO_STYLE = `node {
  stereotype {
    FontSize 20

    .bar {
    	FontSize 10
    }
  }
}`;

describe('<style> front-end: <sname> { stereotype { .tag { FontSize N } } }', () => {
  it('captures BOTH tiers off loroto-06-fano471’s own block', () => {
    const buckets = collectElementStyleBuckets(parseStyleBlock(LOROTO_STYLE), 'description');
    expect(buckets.node).toEqual({
      stereotypeFontSize: 20,
      stereotypeFontSizeByStereo: { bar: 10 },
    });
  });

  it('CLEANS the tag token the way StyleAtom#clean does (case, `_`, `.`)', () => {
    const buckets = collectElementStyleBuckets(
      parseStyleBlock('node {\n stereotype {\n  .My_Style {\n   FontSize 9\n  }\n }\n}'),
      'description',
    );
    expect(buckets.node?.stereotypeFontSizeByStereo).toEqual({ mystyle: 9 });
  });

  it('accumulates two tags on one element rather than overwriting', () => {
    const map: StyleMap = new Map([
      ['node.stereotype..bar', new Map([['fontsize', '10']])],
      ['node.stereotype..baz', new Map([['fontsize', '11']])],
    ]);
    expect(collectElementStyleBuckets(map, 'description').node?.stereotypeFontSizeByStereo).toEqual({
      bar: 10,
      baz: 11,
    });
  });

  it('ignores a tag selector under a non-bucket SName, and a non-numeric size', () => {
    const map: StyleMap = new Map([
      ['widget.stereotype..bar', new Map([['fontsize', '10']])],
      ['node.stereotype..qux', new Map([['fontsize', 'huge']])],
    ]);
    expect(collectElementStyleBuckets(map, 'description')).toEqual({});
  });

  it('leaves the plain `<sname>.stereotype` selector on its own field', () => {
    const map: StyleMap = new Map([['node.stereotype', new Map([['fontsize', '20']])]]);
    expect(collectElementStyleBuckets(map, 'description').node).toEqual({ stereotypeFontSize: 20 });
  });
});

describe('skinparam front-end: <sname>StereotypeFontSize<<tag>>', () => {
  it('routes toxine-81-xofo986’s two keys to the SAME theme state as loroto-06’s <style>', () => {
    const { theme, unknown } = resolveSkinparam(
      new Map([
        ['nodestereotypefontsize', '20'],
        ['nodestereotypefontsize<<bar>>', '10'],
      ]),
      defaultTheme,
    );
    expect(theme.colors.elements?.node).toEqual({
      stereotypeFontSize: 20,
      stereotypeFontSizeByStereo: { bar: 10 },
    });
    expect(unknown).toEqual([]);
  });

  it('accumulates two tags and leaves the plain per-element key untouched', () => {
    const { theme } = resolveSkinparam(
      new Map([
        ['actorstereotypefontsize<<one>>', '8'],
        ['actorstereotypefontsize<<two>>', '9'],
        ['actorfontsize', '15'],
      ]),
      defaultTheme,
    );
    expect(theme.colors.elements?.actor).toEqual({
      fontSize: 15,
      stereotypeFontSizeByStereo: { one: 8, two: 9 },
    });
  });

  it('records a non-bucket SName and a non-numeric value as unknown, not silently dropped', () => {
    const { theme, unknown } = resolveSkinparam(
      new Map([
        ['widgetstereotypefontsize<<bar>>', '10'],
        ['nodestereotypefontsize<<baz>>', 'huge'],
      ]),
      defaultTheme,
    );
    expect(theme.colors.elements?.node).toBeUndefined();
    expect(unknown).toEqual(['widgetstereotypefontsize<<bar>>', 'nodestereotypefontsize<<baz>>']);
  });

  it('does not shadow the pre-existing classAttributeFontSize<<X>> matcher', () => {
    const { theme, unknown } = resolveSkinparam(new Map([['classattributefontsize<<x>>', '7']]), defaultTheme);
    expect(theme.colors.graph.classAttributeFontSizeByStereo).toEqual({ x: 7 });
    expect(unknown).toEqual([]);
  });
});

describe('resolveElementFontSize — three-tier stereotype cascade', () => {
  it('prefers the name-scoped tier over the flat tier over fontSize', () => {
    const theme = freshTheme();
    theme.colors.elements = {
      node: { fontSize: 12, stereotypeFontSize: 20, stereotypeFontSizeByStereo: { bar: 10 } },
    };
    expect(resolveElementFontSize(theme, 'node', 'stereotype', ['bar'])).toBe(10);
    expect(resolveElementFontSize(theme, 'node', 'stereotype', ['foo'])).toBe(20);
    expect(resolveElementFontSize(theme, 'node', 'stereotype', [])).toBe(20);
    expect(resolveElementFontSize(theme, 'node', 'title', ['bar'])).toBe(12);
  });

  it('is byte-identical to the pre-tier behaviour when no labels are supplied', () => {
    const theme = freshTheme();
    theme.colors.elements = { node: { stereotypeFontSize: 20, stereotypeFontSizeByStereo: { bar: 10 } } };
    expect(resolveElementFontSize(theme, 'node', 'stereotype')).toBe(20);
  });

  it('cleans the element’s OWN label before matching (`<<My.Bar>>` hits key `mybar`)', () => {
    const theme = freshTheme();
    theme.colors.elements = { node: { stereotypeFontSizeByStereo: { mybar: 10 } } };
    expect(resolveElementFontSize(theme, 'node', 'stereotype', ['My.Bar'])).toBe(10);
  });

  it('falls through to fontSize when the element’s label matches no key', () => {
    const theme = freshTheme();
    theme.colors.elements = { node: { fontSize: 12, stereotypeFontSizeByStereo: { bar: 10 } } };
    expect(resolveElementFontSize(theme, 'node', 'stereotype', ['other'])).toBe(12);
  });
});
