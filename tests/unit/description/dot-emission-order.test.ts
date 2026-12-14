/**
 * codd-T8 -- DOT node emission order. GraphvizImageBuilder.java:226-227 calls `printGroups(root)` before
 * `printEntities(getUnpackagedEntities())`, so root groups (an empty group is an entity, :416-418) precede
 * root leaves; inside a group, its leaves precede its sub-groups (:431-433). component/misube-65-seni576's
 * jar DOT: sh0006=B, sh0007=C, sh0008=A.
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { captureGraphs } from '../../helpers/capture-graphs.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

function nodeOrder(src: string): string[] {
  const graphs = captureGraphs(() => {
    renderSync(src, { measurer: new DeterministicMeasurer() });
  });
  return graphs[0]!.nodes.map((n) => n.id);
}

describe('DOT node emission order', () => {
  it('emits empty root groups before the unpackaged leaf', () => {
    const src = '@startuml\ncomponent A\ncomponent B {\n}\ncomponent C {\n}\nB -- C\n@enduml';
    // Uids in declaration order: A, B, C.
    expect(nodeOrder(src)).toEqual(['ent0002', 'ent0003', 'ent0001']);
  });

  it('emits a group leaves before its sub-groups, and root groups before root leaves', () => {
    const src = '@startuml\ncomponent R\npackage P {\npackage Q {\ncomponent q\n}\ncomponent p\n}\n@enduml';
    // Uids in declaration order: R, P, Q, q, p.
    expect(nodeOrder(src)).toEqual(['ent0005', 'ent0004', 'ent0001']);
  });
});
