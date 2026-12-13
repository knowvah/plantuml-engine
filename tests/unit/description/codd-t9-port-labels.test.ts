/**
 * codd T9 part 2. `SvekEdge.java:447-468` emits `taillabel`/`headlabel`
 * TABLEs for a link's quantifiers (`purevo-74-pamo264` svek-1.dot:6, 7x13).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { captureGraphs } from '../../helpers/capture-graphs.js';
import type { DotInputEdge } from '../../../src/core/graph-layout.js';

// Code review: the DOT carries ' ' for a quantifier (SvekEdge.java:472-494), so its text is pinned only by the jar SVG
// rows. Revisit if a quantifier fixture is dropped.
const measurer = new DeterministicMeasurer();
const QUANTIFIER_BOX_WIDTH = 7;
const QUANTIFIER_BOX_HEIGHT = 13;

function outerEdges(puml: string): readonly DotInputEdge[] {
  const captured = captureGraphs(() => {
    renderSync(puml, { measurer });
  });
  return captured[0]!.edges;
}

describe('description quantifiers reach the DOT as taillabel/headlabel boxes', () => {
  it('carries both 7x13 boxes (purevo-74-pamo264)', () => {
    const edges = outerEdges(
      '@startuml\nnode n1 {\ncomponent c1\n}\nnode n2 {\ncomponent c2\n}\nn1 "1"-right-"1" n2\n@enduml',
    );
    const edge = edges.find((e) => e.attributes?.tailLabel !== undefined);
    expect(edge?.attributes?.tailLabelWidth).toBe(QUANTIFIER_BOX_WIDTH);
    expect(edge?.attributes?.tailLabelHeight).toBe(QUANTIFIER_BOX_HEIGHT);
    expect(edge?.attributes?.headLabelWidth).toBe(QUANTIFIER_BOX_WIDTH);
    expect(edge?.attributes?.headLabelHeight).toBe(QUANTIFIER_BOX_HEIGHT);
  });

  it('reserves a sprite in each quantifier, as the jar does (eea T1c: TABLE WIDTH="18" and WIDTH="43")', () => {
    const fixture = join(import.meta.dirname, '../../fixtures/emoji-edge-artwork/desc-quantifier-sprite.puml');
    const [edge] = outerEdges(readFileSync(fixture, 'utf8'));
    expect([edge!.attributes?.tailLabelWidth, edge!.attributes?.headLabelWidth]).toEqual([18, 43]);
  });
});
