/**
 * ssd T5: core `CucaDiagramSimplifierState` overrides autarkic state groups deepest first, each with its
 * `GroupMakerState` image, removing their pure inner links.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/dot/CucaDiagramSimplifierState.java:53-108
 */
import { describe, expect, it } from 'vitest';
import { LeafType } from '../../../../src/core/abel/LeafType.js';
import { CucaDiagramSimplifierState, getOrdered } from '../../../../src/core/dot/CucaDiagramSimplifierState.js';
import { setLayoutInputObserver } from '../../../../src/core/graph-layout.js';
import { DotMode } from '../../../../src/core/svek/DotMode.js';
import { InnerStateAutonom } from '../../../../src/core/svek/InnerStateAutonom.js';
import { SvekResult } from '../../../../src/core/svek/SvekResult.js';
import { captureStateLayout } from '../../../helpers/state-layout-capture.js';
import { stateCoreSeams } from '../../../helpers/state-core-seams.js';

describe('getOrdered', () => {
  it('lists groups deepest level first, each level last-declared first', () => {
    const cap = captureStateLayout(
      '@startuml\nstate A {\n  state B {\n    state C {\n      state c1\n    }\n  }\n  state D {\n    state d1\n  }\n}\nstate E {\n  state e1\n}\n@enduml',
    )!;
    // Levels: [A, E] reversed per parent -> {E, A}; then A's children reversed -> {D, B}; then B's -> {C}.
    // `result.add(0, g)` reverses the whole.
    expect(getOrdered(cap.ast.diagram!.getRootGroup()).map((g) => g.getName())).toEqual(['C', 'B', 'D', 'A', 'E']);
  });
});

describe('CucaDiagramSimplifierState#simplify', () => {
  it("overrides the inner group first, then the outer, and removes each pass's pure inner links", () => {
    const cap = captureStateLayout('@startuml\nstate A {\n  state B {\n    [*] --> C\n  }\n}\n@enduml')!;
    const diagram = cap.ast.diagram!;
    const passes: string[][] = [];
    setLayoutInputObserver(({ graph }) => passes.push(graph.nodes.map((n) => n.id)));
    try {
      new CucaDiagramSimplifierState().simplify(diagram, stateCoreSeams(cap), DotMode.NORMAL);
    } finally {
      setLayoutInputObserver(undefined);
    }
    const byName = new Map(diagram.leafs().map((e) => [e.getName(), e]));
    const [a, b, c] = ['A', 'B', 'C'].map((n) => byName.get(n)!);
    const start = diagram.leafs().find((e) => e.getLeafType() === LeafType.CIRCLE_START)!;
    // B's pass lays out the start and C; A's pass lays out B, now a leaf.
    expect(passes).toHaveLength(2);
    expect(passes[0]!.slice().sort()).toEqual([start.getUid(), c!.getUid()].sort());
    expect(passes[1]).toEqual([b!.getUid()]);
    expect([a!.getLeafType(), b!.getLeafType()]).toEqual([LeafType.STATE, LeafType.STATE]);
    expect(a!.isGroup()).toBe(false);
    expect(a!.getSvekImage()).toBeInstanceOf(InnerStateAutonom);
    expect(b!.getSvekImage()).toBeInstanceOf(InnerStateAutonom);
    expect(diagram.getLinks()).toEqual([]);
  });

  it('overrides a concurrent region as STATE_CONCURRENT with its bare pass', () => {
    const cap = captureStateLayout('@startuml\nstate S {\n  state A\n  --\n  state B\n}\n@enduml')!;
    const diagram = cap.ast.diagram!;
    setLayoutInputObserver(() => undefined);
    try {
      new CucaDiagramSimplifierState().simplify(diagram, stateCoreSeams(cap), DotMode.NORMAL);
    } finally {
      setLayoutInputObserver(undefined);
    }
    const regions = diagram.leafs().filter((e) => e.getLeafType() === LeafType.STATE_CONCURRENT);
    // The first region's states stay in S; each later one is a CONCURRENT_STATE group (`CONC1`).
    expect(regions.map((r) => r.getName())).toEqual(['CONC1']);
    for (const r of regions) expect(r.getSvekImage()).toBeInstanceOf(SvekResult);
    const s = diagram.leafs().find((e) => e.getName() === 'S')!;
    expect(s.getLeafType()).toBe(LeafType.STATE);
    expect(s.getSvekImage()).toBeInstanceOf(InnerStateAutonom);
  });
});
