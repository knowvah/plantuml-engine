/**
 * Edge-label parsing/emission gap fixes (class-dot-sync, iteration 20).
 *
 * Four small groups, each verified against a real oracle fixture in
 * test-results/dot-cache/class/<slug>/ (see the slug noted per `it`):
 *
 * - G13: `skinparam linetype ortho` routes the main edge label through
 *   `xlabel` instead of `label` (SvekEdge.java:434-441).
 * - G14: `"role"/mult` (or reversed) association-end syntax — CommandLinkClass
 *   FIRST_ROLE/SECOND_ROLE (CommandLinkClass.java:127,144) — previously
 *   dropped the whole relationship line.
 * - G15: `[[url]]` on a relationship arrow previously dropped the whole line.
 * - G16: `<<stereotype>>` on a relationship arrow previously dropped the
 *   whole line.
 */
import { describe, it, expect } from 'vitest';
import { linkView, parsedLink } from '../../helpers/class-link-view.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { FormulaMeasurer } from '../../../src/core/measurer.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { asParsed, classGraphOf, type WrittenAST } from '../../helpers/class-solved.js';
import { renderSync } from '../../../src/index.js';

const measurer = new FormulaMeasurer();
const oracleMeasurer = new DeterministicMeasurer();

function makeAST(overrides?: Partial<WrittenAST>): WrittenAST {
  return {
    classifiers: [
      { id: 'A', display: 'A', kind: 'class', typeParams: [], members: [] },
      { id: 'B', display: 'B', kind: 'class', typeParams: [], members: [] },
    ],
    relationships: [],
    namespaces: [],
    notes: [],
    ...overrides,
  };
}

/** The label box the DOT reserves for the one link `label` sits on. */
function reserved(label: string, theme = defaultTheme): readonly (number | undefined)[] {
  const ast = makeAST({ relationships: [{ from: 'A', to: 'B', type: 'association', label }] });
  const { labelWidth, labelHeight } = classGraphOf(ast, theme, oracleMeasurer).edges[0]!.attributes!;
  return [labelWidth, labelHeight];
}

/** The `<text>` elements of the one link `label` sits on, as written. */
function drawnTexts(label: string): string[] {
  const svg = renderSync(`@startuml\nclass A\nclass B\nA --> B : ${label}\n@enduml`, { measurer: oracleMeasurer });
  const link = svg.slice(svg.indexOf('class="link"'));
  return [...link.matchAll(/<text [^>]*font-size="(\d+)"[^>]*>([^<]*)</g)].map((m) => `${m[1]!}:${m[2]!}`);
}

// ---------------------------------------------------------------------------
// G13 — skinparam linetype ortho routes the label through xlabel
// ---------------------------------------------------------------------------

describe('G13 — linetype ortho edge label (bujedi-30-cize673, jakapi-64-tine258)', () => {
  const ast = makeAST({
    relationships: [{ from: 'A', to: 'B', type: 'composition', label: 'toC' }],
  });

  it('emits xlabel (not label) under linetype ortho', () => {
    const attrs = classGraphOf(asParsed(ast, ['skinparam linetype ortho']), defaultTheme, measurer).edges[0]!
      .attributes!;
    expect(attrs.label).toBeUndefined();
    expect(attrs.xlabel).toBe('toC');
    expect(attrs.xlabelWidth).toBeGreaterThan(0);
    expect(attrs.xlabelHeight).toBeGreaterThan(0);
  });

  it('still emits label (not xlabel) without linetype ortho — regression guard', () => {
    const attrs = classGraphOf(ast, defaultTheme, measurer).edges[0]!.attributes!;
    expect(attrs.label).toBe('toC');
    expect(attrs.xlabel).toBeUndefined();
  });

  it('leaves taillabel/headlabel as label (never xlabel) under ortho', () => {
    const withMult = makeAST({
      relationships: [{ from: 'A', to: 'B', type: 'composition', fromMultiplicity: '1', toMultiplicity: '*' }],
    });
    const attrs = classGraphOf(asParsed(withMult, ['skinparam linetype ortho']), defaultTheme, measurer).edges[0]!
      .attributes!;
    expect(attrs.tailLabelWidth).toBeGreaterThan(0);
    expect(attrs.headLabelWidth).toBeGreaterThan(0);
    expect(attrs.xlabel).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// G14 — "role"/mult (or reversed) association-end syntax
// ---------------------------------------------------------------------------

describe('G14 — role-name "/" multiplicity toggle (mugobo-34-fede498, nenexe-35-zere033)', () => {
  it('parses a quoted cardinality followed by a bare role on both ends', () => {
    const { rel, view } = parsedLink('User "owner which is very long"/1 -- "0..n"/items Item');
    expect(rel).toMatchObject({ from: 'User', to: 'Item' });
    expect(linkView(rel)).toMatchObject({ type: 'association' });
    expect(view).toMatchObject({
      fromMultiplicity: 'owner which is very long',
      toMultiplicity: '0..n',
      fromRole: '1',
      toRole: 'items',
    });
  });

  it('parses a quoted cardinality followed by a quoted role on both ends', () => {
    const { rel, view } = parsedLink('User "owner"/"1" -- "0..n"/"items" Item');
    expect(rel).toMatchObject({ from: 'User', to: 'Item' });
    expect(view).toMatchObject({
      fromMultiplicity: 'owner',
      toMultiplicity: '0..n',
      fromRole: '1',
      toRole: 'items',
    });
  });

  it('does not drop the relationship when only a role (no cardinality) is given', () => {
    const { rel, view } = parsedLink('User "1" -- Item');
    expect(rel).toMatchObject({ from: 'User', to: 'Item' });
    expect(view.fromMultiplicity).toBe('1');
  });
});

// ---------------------------------------------------------------------------
// G15 — [[url]] on a relationship no longer drops the edge/label
// ---------------------------------------------------------------------------

describe('G15 — [[url]] on a relationship (fitini-85-kupo803, kutazo-40-texe886)', () => {
  it('parses a relationship carrying a URL before the label', () => {
    const { rel, view } = parsedLink('a1 --> a2 [[http://www.google.com]] : foo');
    expect(rel).toMatchObject({ from: 'a1', to: 'a2' });
    expect(linkView(rel)).toMatchObject({ type: 'association' });
    expect(view.label).toBe('foo');
  });

  it('parses a composition relationship carrying a URL before the label', () => {
    const { rel, view } = parsedLink('Car *-- Wheel [[http://plantuml.com]] : has some');
    expect(rel).toMatchObject({ from: 'Car', to: 'Wheel' });
    expect(linkView(rel)).toMatchObject({ type: 'composition' });
    expect(view.label).toBe('has some');
  });
});

// ---------------------------------------------------------------------------
// G16 — <<stereotype>> on a relationship arrow no longer drops the edge
// ---------------------------------------------------------------------------

describe('G16 — <<stereotype>> on a relationship arrow (zapibo-38-kope984, style-stereotype-on-arrow-4)', () => {
  it('parses a relationship carrying a stereotype before the label', () => {
    const { rel, view } = parsedLink('n0 -> n1 <<mystyle>> : label');
    expect(rel).toMatchObject({ from: 'n0', to: 'n1', length: 1 });
    expect(linkView(rel)).toMatchObject({ type: 'association' });
    expect(view.label).toBe('label');
  });
});

// ---------------------------------------------------------------------------
// T12b/M4 cause C — `<<x>>` -> `«x»` before measuring a class link LABEL
// (`.agent-notes/m4-single-line-width.md`, `Guillemet.java:78-88`). Distinct
// from G16 above: G16 is the pre-colon ARROW stereotype, consumed by the
// parser and never measured as label text; this is the post-colon LABEL
// text itself, e.g. `Foo ..> IBar: <<delegate>>`.
// ---------------------------------------------------------------------------

describe('M4 cause C — guillemet rewrite (xopuku-46-nefa571, tebore-53-tese080, tedeba-19-lisi250)', () => {
  it.each([
    ['<<delegate>>', 66],
    ['<<create>>', 52],
    ['<<alias>>', 43],
    ['<<implement>>', 76],
  ])('%s reserves width %i at font 13', (label, expectedWidth) => {
    expect(reserved(label)[0]).toBe(expectedWidth);
  });

  it('rewrites a MID-STRING <<x>> run, not only one at position 0', () => {
    expect(reserved('see <<delegate>> now')).toEqual(reserved('see «delegate» now'));
    expect(drawnTexts('see <<delegate>> now')).toEqual(['13:see «delegate» now']);
  });
});

// ---------------------------------------------------------------------------
// fix(label-size-tag-height) and cdd-T25 -- a magic-arrow label resolves a
// leading <size:N> tag (xamule-03-jeda376: `Book - Foo : <size:30>to Foo >`),
// in the DOT and in the ink. Jar DOT: WIDTH="99" HEIGHT="32": "to Foo" at size
// 30 is 84.9375x30, the arrow block stays at the base font, 13x13
// (`klimt/shape/TextBlockArrow2.java:57,87`), and `marginLabel` adds 2.
// ---------------------------------------------------------------------------

describe('magic-arrow <size:N> (xamule-03-jeda376)', () => {
  it('<size:30>to Foo > reserves the oracle box 99x32', () => {
    expect(reserved('<size:30>to Foo >')).toEqual([99, 32]);
  });

  it('a bare magic-arrow token takes no label margin (`Book -- Foo1 : >`: 13x13)', () => {
    expect(reserved('>')).toEqual([13, 13]);
  });

  it('a text-bearing magic-arrow label with no size tag takes the text, the arrow and the margin', () => {
    const textWidth = oracleMeasurer.measure('toFoo', { family: 'SansSerif', size: 13 }).width;
    expect(reserved('toFoo >')).toEqual([Math.trunc(13 + textWidth + 2), 15]);
  });

  it('draws the resolved text and size, not the literal tag', () => {
    expect(drawnTexts('<size:30>to Foo >')).toEqual(['30:to Foo']);
    expect(drawnTexts('toFoo >')).toEqual(['13:toFoo']);
    expect(drawnTexts('>')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// SI25 D2/D3 -- every guide line of a label sits at the resolved arrow font
// ---------------------------------------------------------------------------

describe('SI25 — a guide-line label takes the resolved arrow font (D2/D3)', () => {
  it('at the default arrow font (13) each of the 4 lines is one glyph slot high and wide', () => {
    const size = 13;
    const font = { family: 'SansSerif', size };
    const widest = Math.max(...['ab', 'cd', 'ef', 'gh'].map((t) => oracleMeasurer.measure(t, font).width));
    expect(reserved('ab >\\ncd <\\n< ef\\n> gh')).toEqual([Math.trunc(size + widest + 2), 4 * size + 2]);
  });
});

// ---------------------------------------------------------------------------
// fix(label-size-tag-height) -- `<U+XXXX>` escapes decode to their glyph in
// the DOT and in the ink. Jar DOT (class/nagega-30-poso418): `«typedef»`
// reserves 59x15, `«alias»` 43x15.
// ---------------------------------------------------------------------------

describe('<U+XXXX> escape decode (nagega-30-poso418)', () => {
  it.each([
    ['<U+00AB>typedef<U+00BB>', [59, 15]],
    ['<U+00AB>alias<U+00BB>', [43, 15]],
  ])('%s reserves the oracle box', (label, box) => {
    expect(reserved(label)).toEqual(box);
  });

  it('draws the decoded glyph, not the literal escape text', () => {
    expect(drawnTexts('<U+00AB>typedef<U+00BB>')).toEqual(['13:«typedef»']);
  });

  it('a magic-arrow label with a trailing escape decodes its remaining text too', () => {
    expect(drawnTexts('<U+00AB>typedef<U+00BB> >')).toEqual(['13:«typedef»']);
  });
});
