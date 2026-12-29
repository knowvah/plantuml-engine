/**
 * Unit tests for `class-port-rows.ts#classPorts` (T1, SI17) -- the
 * ADR-1 "block tree" producer of a class leaf's port bands. NOT wired to
 * any caller in this task; these tests exercise the pure function directly,
 * reproducing T0's jar-verified oracle table
 * (`plans/si17-class-row-ports/decision-journal.md`).
 */
import { describe, it, expect } from 'vitest';
import { captureGraphs } from '../../helpers/capture-graphs.js';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { toSvekDot } from '../../../src/core/svek-dot-emit.js';

/**
 * T3d (cdd5, json-node-shield): the ports of a `json` leaf --
 * EntityImageJson is RECTANGLE_HTML_FOR_PORTS unconditionally
 * (svek/image/EntityImageJson.java:240-242), the SAME mechanism `map`
 * already had, checked BEFORE the shielded-RECTANGLE branch
 * (svek/SvekNode.java:132-137). Before this fix, a json leaf had NO
 * `portRows` at all, so `svek-dot-emit.ts#edgeRef` fell through to the
 * generic ":h" shield every OTHER plaintext node without `portRows` gets --
 * this is `bizasu-70-vaxa243`'s diagnosed defect
 * (`plans/class-divergence-drive-5/diagnosis/S2-edge.md`): the packing
 * (magma) edges between the two json leaves anchored at `:h` where the jar
 * has plain endpoints, which narrowed and re-centred the graph.
 */
describe('the ports of a json leaf (T3d, json-node-shield)', () => {
  const render = (puml: string) => () => {
    renderSync(puml, { measurer: new DeterministicMeasurer() });
  };

  it('gives every json leaf portRows=[] (present, not undefined) and no isPort', () => {
    // A single json leaf alone takes the degenerate no-DOT path
    // (`class-geo-builders-degenerate.ts`), which writes
    // no DOT -- 3+ leaves force the real DOT graph.
    const graphs = captureGraphs(render('@startuml\njson myJsonArray [1,2,3]\njson B 2\njson C 3\n@enduml'));
    const jsonNodes = graphs.flatMap((g) => g.nodes).filter((n) => n.shape === 'plaintext');

    expect(jsonNodes).toHaveLength(3);
    for (const node of jsonNodes) {
      expect(node.portRows).toEqual([]);
      expect(node.isPort).toBeUndefined();
    }
  });

  it('emits the magma edges between json siblings WITHOUT a ":h" suffix on either endpoint', () => {
    // bizasu-70-vaxa243's own shape: 3+ json siblings chained by magma
    // (packing) edges, no user-declared link between them (2 siblings alone
    // produce no magma edge at all -- `Magma.ts`'s own chaining rule).
    const graphs = captureGraphs(render('@startuml\njson A 1\njson B 2\njson C 3\n@enduml'));
    const dot = graphs.map(toSvekDot).join('\n');
    const edgeLines = dot.split('\n').filter((l) => /^sh\d+->sh\d+\[/.test(l));

    expect(edgeLines.length).toBeGreaterThan(0);
    for (const line of edgeLines) {
      expect(line).not.toMatch(/:h->/);
      expect(line).not.toMatch(/->sh\d+:h/);
    }
  });
});
