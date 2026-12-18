/**
 * `state-svek-pass-read.ts` (`renamePass`, and through it `edgeNamesOf`; `drawnClustersOf`), `state-hidden.ts`
 * (`hiddenIdsOf`, `passLinesOf`) and `state-svek-composite.ts` (`compositeLinesOf`, which is not exported and is
 * driven through `layoutCompositeThroughCore`, its only caller): each over the real core pass of a small source.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekResult.java:71-74,126-136
 */
import { describe, expect, it, vi } from 'vitest';

import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { layoutState } from '../../../src/diagrams/state/layout.js';
import { hiddenIdsOf, passLinesOf } from '../../../src/diagrams/state/state-hidden.js';
import { entityNamesOf, layoutCompositeThroughCore } from '../../../src/diagrams/state/state-svek-composite.js';
import { drawnClustersOf, renamePass } from '../../../src/diagrams/state/state-svek-pass-read.js';
import { captureStateLayout } from '../../helpers/state-layout-capture.js';

/** Three notes on `S`: left and top run note to state, right runs state to note. */
const SIDE_NOTES = '@startuml\nstate S\nnote left of S : n1\nnote right of S : n2\nnote top of S : n3\n@enduml';
/** `S` is a cluster of the root pass: its entry and exit points sit on its border. */
const BORDER_POINTS = [
  '@startuml',
  'state S {',
  '  state A',
  '  state in1 <<entryPoint>>',
  '  state out1 <<exitPoint>>',
  '  in1 --> A',
  '  A --> out1',
  '}',
  '[*] --> in1',
  'out1 --> [*]',
  '@enduml',
].join('\n');
const NOTE_ON_CLUSTER =
  '@startuml\nstate S {\n  state in1 <<entryPoint>>\n  state A\n  in1 --> A\n}\nnote right of S : n\n@enduml';
/** Two autarkic composites (one concurrent) beside a root state. */
const NESTED =
  '@startuml\nstate P {\n  state A\n  state B\n  A --> B\n}\nstate Q {\n state R\n --\n state S\n}\nX --> P\n@enduml';

const SB = new MeasurerStringBounder(new DeterministicMeasurer());

/** The root core pass of `source`, with the DOT-id to state-id map read before the driver rewrites the diagram. */
function rootPassOf(source: string) {
  const cap = captureStateLayout(source)!;
  const names = entityNamesOf(cap.ast.diagram!, cap.ast);
  const pass = layoutCompositeThroughCore(cap.ast, cap.theme, cap.measurer);
  return { cap, names, pass };
}

describe('renamePass', () => {
  it('names the nodes and each note edge by state id and keeps the note edge points', () => {
    const { names, pass } = rootPassOf(SIDE_NOTES);
    const renamed = renamePass(pass.root, pass.acc, names);
    expect(renamed.nodes.map((n) => n.id)).toEqual(['__note_0', 'S', '__note_1', '__note_2']);
    expect(renamed.edges.map((e) => e.id)).toEqual([
      '__noteedge___note_0',
      '__noteedge___note_1',
      '__noteedge___note_2',
    ]);
    expect(renamed.edges[0]!.points).toEqual([
      { x: 35.71, y: 108 },
      { x: 47.27, y: 108 },
      { x: 58.84, y: 108 },
      { x: 70.41, y: 108 },
    ]);
    expect([renamed.width, renamed.height]).toEqual([203.46249961853027, 145]);
    expect(renamed.clusters).toBeUndefined();
    expect(renamed).toEqual(pass.result);
  });

  it('reverses the points of a line that runs against state edge, and swaps its end labels', () => {
    const { names, pass } = rootPassOf(SIDE_NOTES);
    const factory = pass.root.getDotStringFactory();
    const layout = factory.getLayoutResult()!;
    const labelled = {
      ...layout,
      edges: layout.edges.map((e) => ({ ...e, tailLabelX: 1, tailLabelY: 2, headLabelX: 3, headLabelY: 4 })),
    };
    vi.spyOn(factory, 'getLayoutResult').mockReturnValue(labelled);
    const flipped = { ...pass.acc, edges: pass.acc.edges.map((e) => ({ ...e, from: e.to, to: e.from })) };

    const same = renamePass(pass.root, pass.acc, names).edges;
    const against = renamePass(pass.root, flipped, names).edges;

    expect(same[0]!.points).toEqual([
      { x: 35.71, y: 108 },
      { x: 47.27, y: 108 },
      { x: 58.84, y: 108 },
      { x: 70.41, y: 108 },
    ]);
    expect([same[0]!.tailLabelX, same[0]!.tailLabelY, same[0]!.headLabelX, same[0]!.headLabelY]).toEqual([1, 2, 3, 4]);
    expect(against.map((e) => e.points)).toEqual(same.map((e) => [...e.points].reverse()));
    expect(against.map((e) => e.id)).toEqual(same.map((e) => e.id));
    for (const e of against) {
      expect([e.tailLabelX, e.tailLabelY, e.headLabelX, e.headLabelY]).toEqual([3, 4, 1, 2]);
    }
    vi.restoreAllMocks();
  });

  it('names a cluster by the id state gave it', () => {
    const { names, pass } = rootPassOf(BORDER_POINTS);
    const solved = pass.root.getDotStringFactory().getLayoutResult()!.clusters!;
    const renamed = renamePass(pass.root, pass.acc, names);
    expect(solved.map((c) => c.id)).not.toEqual(['cluster0']);
    expect(renamed.clusters).toEqual([{ ...solved[0]!, id: 'cluster0' }]);
    expect(renamed.nodes.map((n) => n.id)).toEqual(['__initial__', '__final__', 'in1', 'out1', 'A']);
  });

  it('leaves a note on a cluster freestanding: its line is not folded, so no edge is renamed', () => {
    const { names, pass } = rootPassOf(NOTE_ON_CLUSTER);
    const renamed = renamePass(pass.root, pass.acc, names);
    expect(renamed.edges).toEqual([]);
    expect(renamed.nodes.map((n) => n.id)).toEqual(['__zaent_S', '__note_0', 'in1', 'A']);
  });

  it('throws when the pass is not solved', () => {
    const { names, pass } = rootPassOf(SIDE_NOTES);
    vi.spyOn(pass.root.getDotStringFactory(), 'getLayoutResult').mockReturnValue(undefined);
    expect(() => renamePass(pass.root, pass.acc, names)).toThrow('the core pass is not solved');
    vi.restoreAllMocks();
  });
});

describe('drawnClustersOf', () => {
  it('reads a border-point cluster ink box, drawn box and graphviz box', () => {
    const { names, pass } = rootPassOf(BORDER_POINTS);
    const renamed = renamePass(pass.root, pass.acc, names);
    const drawn = drawnClustersOf(pass.root, pass.acc, renamed, SB);
    expect([...drawn]).toEqual([
      [
        'cluster0',
        {
          ink: { x: -16, y: 98, width: 82, height: 206 },
          drawn: { x: -16, y: 98, width: 82, height: 206 },
          solved: { x: -16, y: 72, width: 82, height: 258 },
        },
      ],
    ]);
  });

  it('reads nothing off a pass with no cluster', () => {
    const { names, pass } = rootPassOf(SIDE_NOTES);
    const renamed = renamePass(pass.root, pass.acc, names);
    expect(drawnClustersOf(pass.root, pass.acc, renamed, SB).size).toBe(0);
  });
});

describe('state-hidden: hiddenIdsOf and passLinesOf', () => {
  function passesOf(source: string) {
    const cap = captureStateLayout(source)!;
    return passLinesOf(layoutState(cap.ast, cap.theme, new DeterministicMeasurer()));
  }

  it('lists the root pass first, then each nested pass in the order the geometry draws them', () => {
    const passes = passesOf(NESTED);
    expect(passes.map((p) => [p.dx, p.dy])).toEqual([
      [7, 7],
      [12, 260],
      [115, 36],
      [115, 101],
    ]);
  });

  it('answers the hidden leaf of the root pass by state id', () => {
    expect([...hiddenIdsOf(passesOf('@startuml\nstate X\nstate Y\nX --> Y\nhide Y\n@enduml'))]).toEqual(['Y']);
  });

  it('answers a hidden border-point cluster, its members included', () => {
    const lines = ['state C {', 'state e <<entryPoint>>', 'e --> b', '}', 'X --> e', 'hide C'];
    const ids = [...hiddenIdsOf(passesOf(`@startuml\n${lines.join('\n')}\n@enduml`))];
    expect(ids.sort()).toEqual(['C', 'b', 'e']);
  });

  it('answers nothing when nothing is hidden, and for no pass', () => {
    expect(hiddenIdsOf(passesOf(NESTED)).size).toBe(0);
    expect(hiddenIdsOf([]).size).toBe(0);
  });
});

describe('compositeLinesOf (through layoutCompositeThroughCore)', () => {
  it('puts each pass lines at the corner drawU draws it, in the root frame', () => {
    const { pass } = rootPassOf(NESTED);
    const { lines } = pass;
    expect([lines.root!.dx, lines.root!.dy]).toEqual([0, 0]);
    expect([...lines.byNode].map(([id, l]) => [id, l.dx, l.dy])).toEqual([
      ['P', 5, 253],
      ['Q::CONC1', 108, 94],
    ]);
    expect([...lines.byRegion].map(([id, ls]) => [id, ls.map((l) => [l!.dx, l!.dy])])).toEqual([
      [
        'Q',
        [
          [108, 29],
          [108, 94],
        ],
      ],
    ]);
  });
});

/** `ClusterLayout#fitToEntryExitPoints` (`Cluster.java:437-440`), on live clusters: it needs core's own pass. */
describe('ClusterLayout#fitToEntryExitPoints', () => {
  const boxOf = (source: string) => {
    const { pass } = rootPassOf(source);
    const cluster = pass.root.getDotStringFactory().getBibliotekon().allCluster()[0]!;
    const before = { ...cluster.getRectangleArea()! };
    cluster.fitToEntryExitPoints(SB);
    return { before, after: { ...cluster.getRectangleArea()! } };
  };

  it('holds the frame solve already fitted onto its border points (graphviz box 72/258 -> 98/206)', () => {
    expect(boxOf(BORDER_POINTS)).toEqual({
      before: { x: -16, y: 98, width: 82, height: 206 },
      after: { x: -16, y: 98, width: 82, height: 206 },
    });
  });

  it('leaves a cluster with no border point as solved', () => {
    const { before, after } = boxOf('@startuml\nstate P {\n  state A\n}\nstate B\nB --> A\n@enduml');
    expect(after).toEqual(before);
  });
});
