/**
 * cdd-T16 (M7/E11): the shared inheritance triangle and stub lines that a `skinparam groupInheritance`-protected parent
 * draws (`dot/Neighborhood.java:69-113`, through core `EntityImageProtected#drawUntranslated`), on the two corpus pages
 * that reach it. Hand-built cases: `tests/unit/core/svek/EntityImageProtected.test.ts`.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderFixtureClass } from '../../oracle/svg-conformance/render-fixture-class.js';

describe('cdd-T16 — lazeju-60-boki114 full pipeline', () => {
  const markup = readFileSync('test-results/dot-cache/class/lazeju-60-boki114/in.puml', 'utf8');
  const measurer = new DeterministicMeasurer();

  it('renders every one of A3`s/A4`s 7 grouped links as a bare solid path, no polygon, in its own <g class="link">', () => {
    const svg = renderFixtureClass(markup, measurer);
    for (const child of ['B3', 'C3', 'D3', 'B4', 'C4', 'D4', 'E4']) {
      const linkMatch = new RegExp(`<!--reverse link A[34] to ${child}-->(.*?)</g>`, 's').exec(svg);
      expect(linkMatch).not.toBeNull();
      expect(linkMatch![1]).not.toContain('<polygon');
      expect(linkMatch![1]).toContain('<path');
    }
    // Exactly TWO shared triangles total in the whole document (one per
    // protected parent), not one per grouped child (7).
    expect(svg.match(/<\/g><polygon/g)).toHaveLength(2);
    // cdd3-T-D3: each stub ends where the grouped links meet, the jar's own x2.
    expect(svg).toMatch(/<polygon[^>]*\/><line [^>]*x2="370\.58"/);
    expect(svg).toMatch(/<polygon[^>]*\/><line [^>]*x2="667\.58"/);
  });
});

// cdd-T16b (E11, `Neighborhood.java:97-113`): jakapi's `Group` is the
// harder shape lazeju never reaches -- TWO distinct sametail contact
// points (real graphviz did NOT merge all 3 children to one spot either,
// jar-verified: 2 `<polygon>` before any allButSametails line) PLUS two
// other (non-inheritance) links touching the same protected leaf (`User
// o-- Group`, `Group o-- Activity`).
describe('cdd-T16b — jakapi-64-tine258 full pipeline (allButSametails)', () => {
  const markup = readFileSync('test-results/dot-cache/class/jakapi-64-tine258/in.puml', 'utf8');
  const measurer = new DeterministicMeasurer();

  it('renders Group`s grouped inheritance links bare, and its two association links undisturbed', () => {
    const svg = renderFixtureClass(markup, measurer);
    // PLACEHOLDER is `hide`-n -- its own `Group <|-- PLACEHOLDER` edge
    // draws no `<g class="link">` at all (`Link.java:459`'s isHidden OR),
    // so only Events/Travels are checked here.
    for (const child of ['Events', 'Travels']) {
      const linkMatch = new RegExp(`<!--reverse link Group to ${child}-->(.*?)</g>`, 's').exec(svg);
      expect(linkMatch).not.toBeNull();
      expect(linkMatch![1]).not.toContain('<polygon');
    }
    // Two contact points and two other links: two triangles with their stubs, then two plain stubs.
    expect(svg).toMatch(/(<polygon[^>]*\/><line [^>]*\/>){2}(<line [^>]*\/>){2}/);
    // The two association links (`o--`) keep their own decor -- untouched
    // by the grouped-inheritance suppression.
    expect(svg).toContain('<!--reverse link User to Group-->');
    expect(svg).toContain('<!--reverse link Group to Activity-->');
  });
});
