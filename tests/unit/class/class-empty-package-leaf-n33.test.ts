/**
 * G2 N33 — collapsed-empty `package`/`namespace` leaf (`Classifier
 * .collapsedGroup`) draws its OWN small `EntityImageEmptyPackage`
 * folder-tab icon instead of the generic classifier box. Jar-verified
 * against `gatula-10-bifu561` (`package foo {}` / `namespace bar {}` /
 * `class qux {}`): geometry (39.425x48 for "foo"), color (classifier-box
 * defaults, NOT the package-cluster's own `packageBorderColor`), and
 * unwrapped draw structure (`<path>`/`<line>`/`<text>` siblings, no
 * `<g class="entity">`).
 */
import { describe, it, expect } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderClassFixture } from '../../oracle/svg-conformance/render-fixture-class.js';
const detMeasurer = new DeterministicMeasurer();

describe('renderClassFixture — gatula-10-bifu561 end-to-end', () => {
  it('an empty package/namespace draws unwrapped; a real classifier still wraps', () => {
    const svg = renderClassFixture(
      `@startuml
package foo {
}

namespace bar {
}

class qux {}
@enduml`,
      detMeasurer,
    );
    // qux (real classifier) still gets the normal <g class="entity"> wrap.
    expect(svg).toContain('<!--class qux--><g class="entity"');
    // foo/bar (collapsed-empty) do not -- no comment, no wrapper, matching
    // jar's own bare-sibling structure (module doc comment above).
    expect(svg).not.toContain('<!--class foo-->');
    expect(svg).not.toContain('<!--class bar-->');
  });
});
