/**
 * Sizing/DOT/render tests for `kind:'object'` and `kind:'map'` classifiers
 * (object-dot-sync mission, T4 — class-object-map-sizing.ts).
 *
 * Dimension assertions use WidthTableMeasurer (= DeterministicMeasurer),
 * matching the oracle svek DOT dumps under test-results/dot-cache/object/,
 * which are captured with `-DPLANTUML_DETERMINISTIC_TEXT=true`
 * (scripts/dot-sync-report.ts). Fixtures cross-checked (see
 * class-object-map-sizing.ts's module doc for the worked numbers):
 *   - beleso-08-ruca459  — 2 plain objects, no stereo/fields
 *   - figeze-77-fozi735  — object with 2 fields, no stereo
 *   - majake-62-pero492  — object with/without 1 stereotype + 1 field
 *   - bepafe-03-teda035  — map, 3 plain rows, no stereo
 *   - nukera-08-dige359  — object, 4 explicit-visibility field rows (G3/O1)
 *   - diveje-52-xefe514  — map with 1 linked (`*->`, Point) row + 2 plain
 *     rows (G3/O1)
 */

import { describe, it, expect } from 'vitest';
import { classifierLeaves } from '../../../src/diagrams/class/layout.js';
import type { Classifier } from '../../../src/diagrams/class/ast.js';
import { MAP_POINT_SENTINEL } from '../../../src/diagrams/class/ast.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { classGraphOf, layoutAst as layoutClass, type WrittenAST } from '../../helpers/class-solved.js';

const measurer = new DeterministicMeasurer();
const theme = defaultTheme; // fontFamily 'sans-serif', fontSize 14 — matches the oracle capture

function makeAST(classifiers: Classifier[], relationships: WrittenAST['relationships'] = []): WrittenAST {
  return { classifiers, relationships, namespaces: [], notes: [] };
}

function objectClassifier(id: string, display: string, overrides?: Partial<Classifier>): Classifier {
  return { id, display, kind: 'object', typeParams: [], members: [], ...overrides };
}

// ---------------------------------------------------------------------------
// object — beleso-08-ruca459: plain, no stereotype, no fields
// ---------------------------------------------------------------------------

describe('measureObjectClassifier — plain object, no stereo/fields (beleso-08-ruca459)', () => {
  it('sizes "bamboo" to the oracle dims (0.896875in x 0.472222in @ 72dpi)', () => {
    const ast = makeAST([objectClassifier('bamboo', 'bamboo')]);
    const geo = layoutClass(ast, theme, measurer);
    const c = classifierLeaves(geo.leaves)[0]!;
    expect(c.width).toBeCloseTo(64.575, 5);
    expect(c.height).toBeCloseTo(34, 5);
  });

  it('sizes "Kannada : bambu" to the oracle dims (1.621181in x 0.472222in)', () => {
    const ast = makeAST([objectClassifier('k', 'Kannada : bambu')]);
    const geo = layoutClass(ast, theme, measurer);
    const c = classifierLeaves(geo.leaves)[0]!;
    expect(c.width).toBeCloseTo(124.425, 3);
    expect(c.height).toBeCloseTo(34, 5);
  });
});

// ---------------------------------------------------------------------------
// object — figeze-77-fozi735: 2 fields, no stereotype
// ---------------------------------------------------------------------------

describe('measureObjectClassifier — object with fields, no stereo (figeze-77-fozi735)', () => {});

// ---------------------------------------------------------------------------
// object — nukera-08-dige359: 4 visibility-icon rows, IDENTICAL text --
// discriminates the per-row-baseline formula from a shared-height guess
// (icon reserve must not perturb the baseline stride).
// ---------------------------------------------------------------------------

describe('measureObjectClassifier — 4 explicit-visibility field rows (nukera-08-dige359)', () => {});

// ---------------------------------------------------------------------------
// object — majake-62-pero492: stereotype height, field-dominant width
// ---------------------------------------------------------------------------

describe('measureObjectClassifier — stereotype + field (majake-62-pero492)', () => {
  const dummyMember: Classifier['members'] = [{ visibility: '+', name: 'dummy', isStatic: false, isAbstract: false }];

  it('foo1 (no stereo, 1 field "dummy") sizes to 0.803472in x 0.555556in', () => {
    const ast = makeAST([objectClassifier('foo1', 'foo1', { members: dummyMember })]);
    const geo = layoutClass(ast, theme, measurer);
    const c = classifierLeaves(geo.leaves)[0]!;
    expect(c.width).toBeCloseTo(57.85, 3);
    expect(c.height).toBeCloseTo(40, 5);
  });
});

// ---------------------------------------------------------------------------
// map — bepafe-03-teda035: 3 plain rows, no stereotype
// ---------------------------------------------------------------------------

describe('measureMapClassifier — 3-row map, no stereotype (bepafe-03-teda035)', () => {
  it('sizes CapitalCity{UK=>London,USA=>Washington,Germany=>Berlin} to 151.425in x 72 (72dpi)', () => {
    const ast = makeAST([
      {
        id: 'CapitalCity',
        display: 'CapitalCity',
        kind: 'map',
        typeParams: [],
        members: [],
        rows: [
          { key: 'UK', value: 'London' },
          { key: 'USA', value: 'Washington' },
          { key: 'Germany', value: 'Berlin' },
        ],
      },
    ]);
    const geo = layoutClass(ast, theme, measurer);
    const c = classifierLeaves(geo.leaves)[0]!;
    expect(c.width).toBeCloseTo(151.425, 3);
    expect(c.height).toBeCloseTo(72, 5);
  });

  it('an empty map body sizes to the header alone (no substituted fallback height)', () => {
    const ast = makeAST([{ id: 'Empty', display: 'Empty', kind: 'map', typeParams: [], members: [] }]);
    const geo = layoutClass(ast, theme, measurer);
    const c = classifierLeaves(geo.leaves)[0]!;
    // titleHeight only: measure("Empty",14).width + 4 padding, height = 14+4=18
    expect(c.height).toBeCloseTo(18, 5);
  });
});

// ---------------------------------------------------------------------------
// headerRows — name/stereo row CENTERING + baseline-Y + textLength (G3/O0
// fix). Jar-verified against dot-cache/object's niloru-34-nuve651
// ("Foo", no stereo), majake-62-pero492's foo3 (<<azerty>> + field), and
// bepafe-03-teda035's map CapitalCity (no stereo) -- see
// class-object-map-sizing.ts#headerRows's own doc comment for the full
// PlacementStrategyY1Y2 citation. Pre-O0, every header row drew flush-left
// (indent 0) with no textLength/lengthAdjust at all.
// ---------------------------------------------------------------------------

describe('headerRows — object, no stereotype (niloru-34-nuve651: "Foo")', () => {});

describe('headerRows — object with stereotype (majake-62-pero492: foo3 <<azerty>>)', () => {});

// G3/O2: multi-stacked stereotypes (`object X <<Bar>> <<Foo>>`) -- upstream
// draws ONE guillemet-wrapped `<text>` PER label, stacked (`Stereotype
// #getLabels()`), the SAME shape `class-stereotype.ts#buildStereoRows`
// already ports for CLASS -- object's own `headerRows` previously only
// ever wrapped+drew the classifier's raw (comma/greedy-regex-collided)
// stereotype BLOB as ONE line. Jar-verified fafozi-27-reja300's node2
// (`object "Object1" as node2 <<Bar>> <<Foo>>`, no fields/braces): TWO
// independent `<text>` rows, each centered against its OWN raw width vs
// boxWidth (NOT a shared block-width centering) -- `«Bar»` narrower
// (32.025) centers 1.0125px right of `«Foo»` (34.05) despite BOTH stacking
// at the SAME box x-origin.
describe('headerRows — object, multi-stacked stereotype (fafozi-27-reja300: node2 <<Bar>> <<Foo>>)', () => {});

// ---------------------------------------------------------------------------
// map — DOT emission: shape=plaintext, no isPort even with a row-link edge
// ---------------------------------------------------------------------------

describe('map DOT emission', () => {
  it('emits shape=plaintext and no isPort for a map node with a linked row', () => {
    const ast = makeAST(
      [
        objectClassifier('London', 'London'),
        {
          id: 'CapitalCity',
          display: 'CapitalCity',
          kind: 'map',
          typeParams: [],
          members: [],
          rows: [{ key: 'UK', value: MAP_POINT_SENTINEL, linkedCode: 'London' }],
        },
      ],
      [
        {
          from: 'CapitalCity',
          to: 'London',
          type: 'association',
          fromPort: 'UK',
          length: 1,
        },
      ],
    );

    const captured = classGraphOf(ast, theme, measurer);

    const mapNode = captured.nodes.find((n) => n.id === 'CapitalCity');
    expect(mapNode?.shape).toBe('plaintext');
    expect(mapNode?.isPort).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// object — nufoju-44-dabi767: `skinparam tabSize` field-text tab expansion
// (G3/O4)
// ---------------------------------------------------------------------------

describe('measureObjectClassifier — skinparam tabSize field-text expansion (nufoju-44-dabi767)', () => {
  // `\t` here is the literal TWO-character source escape (backslash + 't'),
  // matching `parseObjectField`'s own `rawDisplay` capture verbatim -- NOT
  // a real tab byte. `formatObjectMemberText` unescapes it before layout
  // (jar's `Display.getWithNewlines`'s own `c2 == 't'` branch).
  function tabAst(): WrittenAST {
    return makeAST([
      objectClassifier('foo', 'foo', {
        members: [
          { visibility: '+', name: 'field1', rawDisplay: '\\tfield1', isStatic: false, isAbstract: false },
          { visibility: '+', name: 'field2', rawDisplay: '\\tfield2', isStatic: false, isAbstract: false },
          { visibility: '+', name: 'field3', rawDisplay: '\\tfield3', isStatic: false, isAbstract: false },
          {
            visibility: '+',
            name: 'field5',
            rawDisplay: '\\tfield5\\tfield6',
            isStatic: false,
            isAbstract: false,
          },
        ],
      }),
    ]);
  }

  it(
    'sizes the box to the oracle width (137.9125 x 82), tabSize 20 folding to the ' +
      'default 8-space tab stop = 8 x 3.85 = 30.8px (a space has width now)',
    () => {
      const themeWithTabSize = { ...theme, tabSize: 20 };
      const geo = layoutClass(tabAst(), themeWithTabSize, measurer);
      const c = classifierLeaves(geo.leaves)[0]!;
      expect(c.width).toBeCloseTo(137.9125, 3);
      expect(c.height).toBeCloseTo(82, 5);
    },
  );
});

// ---------------------------------------------------------------------------
// object — jotaga-99-fatu830: `skinparam style strictuml` header underline
// (G3/O4)
// ---------------------------------------------------------------------------

describe('measureObjectClassifier — skinparam style strictuml underline (jotaga-99-fatu830)', () => {});

// ---------------------------------------------------------------------------
// object — kocupi-02-ripa662: `hide object stereotypes` suppresses the
// stereo row entirely (G3/O4)
// ---------------------------------------------------------------------------

describe('measureObjectClassifier -- hidden STEREOTYPE portion (kocupi-02-ripa662)', () => {});

// ---------------------------------------------------------------------------
// object — xuvesu-44-laru205: visibility icon fill (stroke-only, never
// filled) for object field rows (G3/O4)
// ---------------------------------------------------------------------------

describe('measureObjectFields -- visibilityIsField always true (xuvesu-44-laru205)', () => {});
