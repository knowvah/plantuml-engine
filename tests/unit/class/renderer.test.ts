import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
// CDD T18: `classBackground` is a `Paint` since D8; these assertions are
// about its FLAT default value (`HColors#noGradient`, `core/paint.ts`).
import { renderClassFixture } from '../../oracle/svg-conformance/render-fixture-class.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

/** A hand-built geometry: `classifiers` are its `leaves`. A note is core's image, so it comes from a layout. */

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
      const svg = renderClassFixture(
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
      'unpackaged leaf was declared FIRST in source (jar: P.A, P.N, X, Y, GMN6)',
    () => {
      const svg = renderClassFixture(
        '@startuml\nclass X\npackage P {\nclass A\nnote "n" as N\n}\nclass Y\nnote left of X : hello\n@enduml',
        new DeterministicMeasurer(),
      );
      const order = [...svg.matchAll(/data-qualified-name="([^"]*)"/g)].map((m) => m[1]);
      // cdd5-T5d: `P.N` -- the freestanding alias is group-qualified, as in jar.
      // The attached note is named by its `getUniqueSequence("GMN")` quark (`CommandFactoryNoteOnEntity.java:340-341`).
      expect(order).toEqual(['P', 'P.A', 'P.N', 'X', 'Y', 'GMN6']);
    },
  );
});
