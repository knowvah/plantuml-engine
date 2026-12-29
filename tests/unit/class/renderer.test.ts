import { describe, it, expect } from 'vitest';
import { renderClass } from '../../../src/diagrams/class/renderer.js';
import { assembleSvg, renderSync } from '../../../src/index.js';
import type { ClassGeometry, ClassifierGeo } from '../../../src/diagrams/class/layout.js';
import type { NoteGeo } from '../../../src/diagrams/class/note-layout-types.js';
import { defaultTheme, darkTheme, deepMergeTheme } from '../../../src/core/theme.js';
// CDD T18: `classBackground` is a `Paint` since D8; these assertions are
// about its FLAT default value (`HColors#noGradient`, `core/paint.ts`).
import { renderFixtureClass } from '../../oracle/svg-conformance/render-fixture-class.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

/** T3: `ClassGeometry.leaves` replaces `classifiers`/`notes` -- callers keep
 *  passing those two (mechanical migration, no assertion changes); this
 *  helper folds them into `leaves` (today's `[...classifiers, ...notes]`
 *  concatenation order, unchanged). */
interface MinimalGeoOverrides {
  totalWidth?: number;
  totalHeight?: number;
  rawWidth?: number;
  rawHeight?: number;
  classifiers?: ClassifierGeo[];
  notes?: NoteGeo[];
  measurer?: NonNullable<ClassGeometry['measurer']>;
}

function makeMinimalGeo(overrides?: MinimalGeoOverrides): ClassGeometry {
  const { classifiers = [], notes = [], ...rest } = overrides ?? {};
  return {
    totalWidth: 300,
    totalHeight: 200,
    measurer: new DeterministicMeasurer(),
    ...rest,
    leaves: [...classifiers, ...notes],
  };
}

// ---------------------------------------------------------------------------
// AC7: minimal geometry → starts with <svg
// ---------------------------------------------------------------------------

describe('renderClass — minimal geometry', () => {
  it('returns a string starting with <svg', () => {
    const svg = assembleSvg(renderClass(makeMinimalGeo(), defaultTheme));
    expect(svg.startsWith('<svg')).toBe(true);
  });

  it('embeds width and height from geometry', () => {
    const svg = assembleSvg(renderClass(makeMinimalGeo(), defaultTheme));
    // G2 N1: class routes through `assembleClassShell`, jar's own
    // `width="Npx"` root-attribute convention (matching description's
    // `assembleKlimtShell`), not the generic `svgRoot`'s bare `width="N"`.
    expect(svg).toContain('width="300px"');
    expect(svg).toContain('height="200px"');
  });

  it('folds the background into the root style attribute, not a body <rect> for white (G2 N1/N4)', () => {
    const svg = assembleSvg(renderClass(makeMinimalGeo(), defaultTheme));
    // jar's class SVGs never draw a body-level canvas rect for the DEFAULT
    // white background -- background is part of the root
    // `<svg style="...background:...;">` attribute
    // (`renderer-shell.ts#assembleClassShell` -> `assembleDocumentShell`).
    // G2 N4: a NON-default background DOES get a body rect too -- see the
    // 'non-default background' describe block below.
    expect(svg).toContain('background:#FFFFFF;');
    expect(svg).not.toContain('<rect x="0" y="0"');
  });
});

// ---------------------------------------------------------------------------
// Namespace boxes
// ---------------------------------------------------------------------------

describe('renderClass — namespaces', () => {
  // Core `Cluster#drawU` draws them (#302): `USymbolFolder`'s tab-notch outline, a <path>, the tab's <line> and the
  // bold title, never a <rect>. Jar values: `tests/fixtures/class-cluster-core/svek-ps-folder.svg`.
  const svg = renderSync('@startuml\npackage P {\n  class A\n}\n@enduml', { measurer: new DeterministicMeasurer() });
  const cluster = /<g class="cluster".*?<\/g>/s.exec(svg)?.[0] ?? '';

  it('emits a folder-tab <path> outline for each namespace, not a <rect>', () => {
    expect(cluster).toContain('<path d="M8.5,6 L18.863,6');
    expect(cluster).not.toContain('<rect');
  });

  it('emits the tab line under the title', () => {
    expect(cluster).toContain('<line x1="6" y1="26" x2="28.363" y2="26"');
  });

  it('emits the namespace label as bold text', () => {
    expect(cluster).toMatch(/<text [^>]*font-weight="700"[^>]*>P<\/text>/);
  });

  it('strokes it with the default black 1.5 border', () => {
    expect(cluster.match(/style="stroke:#000;stroke-width:1.5;"/g)).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// Theme propagation
// ---------------------------------------------------------------------------

describe('renderClass — theme propagation', () => {
  it('uses dark theme background color', () => {
    const svg = assembleSvg(renderClass(makeMinimalGeo(), darkTheme));
    expect(svg).toContain(darkTheme.colors.background);
  });
});

// ---------------------------------------------------------------------------
// G2 N4: non-default background -- canonical color + explicit body <rect>
// ---------------------------------------------------------------------------

describe('renderClass — non-default background (G2 N4)', () => {
  it('resolves a named CSS color to its canonical jar hex in the root style', () => {
    const redTheme = { ...defaultTheme, colors: { ...defaultTheme.colors, background: 'red' } };
    const svg = assembleSvg(renderClass(makeMinimalGeo(), redTheme));
    // jar resolves `skinparam BackgroundColor red` to `#FF0000` (HColorSet's
    // named-color table), never the raw CSS keyword -- verified against
    // `bovuze-89-noja934`/`nikoxo-78-dega884` (test-results/dot-cache/class).
    expect(svg).toContain('background:#FF0000;');
    expect(svg).not.toContain('background:red;');
  });

  it('draws an explicit full-canvas <rect> when background is neither black nor white', () => {
    const redTheme = { ...defaultTheme, colors: { ...defaultTheme.colors, background: 'red' } };
    const geo = makeMinimalGeo({ totalWidth: 71, totalHeight: 68 });
    const svg = assembleSvg(renderClass(geo, redTheme));
    // jar draws `<rect x="0" y="0" width="W" height="H" fill="<bg>"
    // style="stroke:none;stroke-width:1;"/>` as the body <g>'s FIRST child
    // whenever the resolved background isn't #000000/#FFFFFF/transparent
    // (`svg-graphics-core.ts#setupBackcolor`'s own exclusion list, mirrored
    // here for class's pure-string shell -- verified against 8/718 fixtures
    // with a non-default `skinparam BackgroundColor`).
    expect(svg).toContain('<rect x="0" y="0" width="71" height="68" fill="#F00"');
  });

  it('does NOT draw the full-canvas <rect> for the default white background', () => {
    const svg = assembleSvg(renderClass(makeMinimalGeo(), defaultTheme));
    expect(svg).not.toContain('<rect x="0" y="0"');
  });

  it('does NOT draw the full-canvas <rect> for an explicit black background', () => {
    const blackTheme = { ...defaultTheme, colors: { ...defaultTheme.colors, background: '#000000' } };
    const svg = assembleSvg(renderClass(makeMinimalGeo(), blackTheme));
    expect(svg).not.toContain('<rect x="0" y="0"');
  });

  it('does NOT draw the full-canvas <rect> for a transparent background', () => {
    const transparentTheme = {
      ...defaultTheme,
      colors: { ...defaultTheme.colors, background: 'transparent' },
    };
    const svg = assembleSvg(renderClass(makeMinimalGeo(), transparentTheme));
    expect(svg).not.toContain('<rect x="0" y="0"');
  });
});

// ---------------------------------------------------------------------------
// AC5 & AC6: classPlugin.accepts()
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// G2 N66 (near-zero harvest, `vinujo-78-kapo329`): `skinparam
// diagramBorderColor` -- `core/diagram-border.ts`.
// ---------------------------------------------------------------------------
describe('renderClass — diagramBorderColor (G2 N66)', () => {
  it(
    'draws a whole-canvas <rect fill="none"> border, jar-verified BYTE-EXACT ' +
      'against vinujo-78-kapo329 (rawWidth=109.7875, rawHeight=62 -> rect ' +
      '113.7875 x 66)',
    () => {
      const theme = deepMergeTheme(defaultTheme, { colors: { graph: { diagramBorderColor: 'black' } } });
      const geo = makeMinimalGeo({ totalWidth: 115, totalHeight: 68, rawWidth: 109.7875, rawHeight: 62 });
      const svg = assembleSvg(renderClass(geo, theme));
      expect(svg).toContain(
        '<rect x="0" y="0" width="113.788" height="66" fill="none" stroke="#000" stroke-width="1"/>',
      );
    },
  );

  it('resolves a named CSS color to its canonical hex (not the raw keyword)', () => {
    const theme = deepMergeTheme(defaultTheme, { colors: { graph: { diagramBorderColor: 'red' } } });
    const geo = makeMinimalGeo({ totalWidth: 115, totalHeight: 68, rawWidth: 109.7875, rawHeight: 62 });
    const svg = assembleSvg(renderClass(geo, theme));
    expect(svg).toContain('stroke="#F00"');
  });

  it('does NOT draw the border when diagramBorderColor is unset (zero behavior change)', () => {
    const geo = makeMinimalGeo({ totalWidth: 115, totalHeight: 68, rawWidth: 109.7875, rawHeight: 62 });
    const svg = assembleSvg(renderClass(geo, defaultTheme));
    expect(svg).not.toContain('fill="none" stroke=');
  });

  it('does NOT draw the border when rawWidth/rawHeight are unset (no block to size it from)', () => {
    const theme = deepMergeTheme(defaultTheme, { colors: { graph: { diagramBorderColor: 'black' } } });
    const geo = makeMinimalGeo({ totalWidth: 115, totalHeight: 68 });
    const svg = assembleSvg(renderClass(geo, theme));
    expect(svg).not.toContain('fill="none" stroke=');
  });

  it('sizes the border from the raw block, whatever canvas the ink asked for (TextBlockExporter.java:310-314)', () => {
    const theme = deepMergeTheme(defaultTheme, { colors: { graph: { diagramBorderColor: 'black' } } });
    const geo = makeMinimalGeo({ totalWidth: 200, totalHeight: 150, rawWidth: 109.7875, rawHeight: 62 });
    const svg = assembleSvg(renderClass(geo, theme));
    expect(svg).toContain('<rect x="0" y="0" width="113.788" height="66" fill="none" stroke="#000" stroke-width="1"/>');
  });
});

describe('renderClass — notes', () => {
  it('draws a folded note box (fill #FEFFDD), and text', () => {
    const geo = makeMinimalGeo({
      notes: [
        {
          uid: 'ent0001',
          id: '__note_0',
          kind: 'note',
          x: 20,
          y: 30,
          width: 80,
          height: 40,
          lines: ['hello', 'world'],
          lineWidths: [30, 30],
        },
      ],
    });
    const svg = assembleSvg(renderClass(geo, defaultTheme));
    // cdd-T8 (A5/M2): the note body is a `<path>` (`Opale.getPolygonNormal`'s
    // vertex order), not a `<polygon>` -- `EntityImageNote.java:275-289`.
    expect(svg).toContain('<path d="M20,30 L20,70');
    expect(svg).toContain('#FEFFDD');
    expect(svg).toContain('hello');
    expect(svg).toContain('world');
  });

  it("G2/N21: renders EACH line with its OWN textLength, not the box's shared width", () => {
    const geo = makeMinimalGeo({
      notes: [
        {
          uid: 'ent0001',
          id: '__note_0',
          kind: 'note',
          x: 20,
          y: 30,
          width: 80,
          height: 40,
          lines: ['a longer line', 'x'],
          lineWidths: [72.5, 6.125],
        },
      ],
    });
    const svg = assembleSvg(renderClass(geo, defaultTheme));
    expect(svg).toContain('textLength="72.5"');
    // Rule 5: single-character text carries no textLength (one glyph has no
    // inter-character spacing to adjust), so assert its ABSENCE.
    expect(svg).not.toContain('textLength="6.125"');
  });
});

// ---------------------------------------------------------------------------
// Mission leaf-draw-order T4: full parse->layout->render pipeline, exercising
// core's `Bibliotekon#allNodes` order, not a
// hand-built `ClassGeometry` (those bypass `layoutClass`
// entirely and stay in concatenation order -- see `class-leaf-fold-render
// .test.ts`'s own T3 doc comment).
// ---------------------------------------------------------------------------
describe('renderClass — leaf draw order (mission leaf-draw-order T4)', () => {
  it(
    'D5: a tip note on a hidden host still draws (jar probe 2026-08-15, ' +
      'pinned jar: hello=1, 223x84; port before T4: hello=0)',
    () => {
      const svg = renderFixtureClass(
        '@startuml\nclass A {\n  m\n}\nclass C\nnote left of A::m\nhello\nend note\nhide A\n@enduml',
        new DeterministicMeasurer(),
      );
      expect(svg).toContain('width="223px" height="84px"');
      expect((svg.match(/hello/g) ?? []).length).toBe(1);
      // The hidden host itself still draws nothing.
      expect(svg).not.toContain('data-qualified-name="A"');
    },
  );

  it(
    'D1/D2: packaged leaves draw before unpackaged ones, even when the ' +
      'unpackaged leaf was declared FIRST in source (jar: P.A, P.N, X, Y, GMN6 ' +
      "-- this port's own note-naming scheme differs from jar's, orthogonal " +
      "to this test's own ORDER claim)",
    () => {
      const svg = renderFixtureClass(
        '@startuml\nclass X\npackage P {\nclass A\nnote "n" as N\n}\nclass Y\nnote left of X : hello\n@enduml',
        new DeterministicMeasurer(),
      );
      const order = [...svg.matchAll(/data-qualified-name="([^"]*)"/g)].map((m) => m[1]);
      // cdd5-T5d: `P.N` -- the freestanding alias is group-qualified, as in jar.
      expect(order).toEqual(['P', 'P.A', 'P.N', 'X', 'Y', '__note_1']);
    },
  );
});
