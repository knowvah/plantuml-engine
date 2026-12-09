/**
 * ssd T5, T10: core `GroupMakerState`'s four `getImage` arms, and its nested passes against the jar's: for every
 * composite state golden, each pass core's simplifier lays out equals the golden's `svek-N.dot` at the same position
 * structurally, and in node sizes (within the state size backlog) when no node is a nested group's image (whose
 * extent is a stand-in here, `state-core-seams.ts`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/GroupMakerState.java:56-173
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { IllegalArgumentException, UnsupportedOperationException } from '../../../../src/core/real/AbstractReal.js';
import { GroupType } from '../../../../src/core/abel/GroupType.js';
import { CucaDiagramSimplifierState } from '../../../../src/core/dot/CucaDiagramSimplifierState.js';
import { setLayoutInputObserver, type DotInputGraph } from '../../../../src/core/graph-layout.js';
import { ConcurrentStates } from '../../../../src/core/svek/ConcurrentStates.js';
import { DotMode } from '../../../../src/core/svek/DotMode.js';
import { GroupMakerState } from '../../../../src/core/svek/GroupMakerState.js';
import { EntityImageState } from '../../../../src/core/svek/image/EntityImageState.js';
import { InnerStateAutonom } from '../../../../src/core/svek/InnerStateAutonom.js';
import { SvekResult } from '../../../../src/core/svek/SvekResult.js';
import { compareStructural, dotInputToStructural, parseSvekDot } from '../../../oracle/svek-dot.js';
import { captureStateLayout, type StateLayoutCapture } from '../../../helpers/state-layout-capture.js';
import { stateCoreSeams } from '../../../helpers/state-core-seams.js';
import { parseStyledState } from '../../../helpers/state-style-source.js';

const GOLDENS = join(import.meta.dirname, '../../../../oracle/goldens/state');

function withGraphs<T>(run: () => T): { value: T; graphs: DotInputGraph[] } {
  const graphs: DotInputGraph[] = [];
  setLayoutInputObserver(({ graph }) => graphs.push(graph));
  try {
    return { value: run(), graphs };
  } finally {
    setLayoutInputObserver(undefined);
  }
}

function makerOf(cap: StateLayoutCapture, name: string): GroupMakerState {
  const diagram = cap.ast.diagram!;
  const group = diagram.groups().find((g) => g.getName() === name)!;
  return new GroupMakerState(diagram, group, stateCoreSeams(cap));
}

describe('GroupMakerState#getImage', () => {
  it('answers an EntityImageState for an empty group', () => {
    const source = '@startuml\nstate S {\n}\nstate S : body\n[*] --> S\n@enduml';
    // A fresh parse: the render's own layout already ran the STATE simplifier over its diagram (ssd T8).
    const cap = { ...captureStateLayout(source)!, ast: parseStyledState(source) };
    const group = cap.ast.diagram!.groups().find((g) => g.getName() === 'S')!;
    expect(group.countChildren()).toBe(0);
    expect(new GroupMakerState(cap.ast.diagram!, group, stateCoreSeams(cap)).getImage()).toBeInstanceOf(
      EntityImageState,
    );
  });

  it('wraps a composite pass in an InnerStateAutonom', () => {
    const cap = captureStateLayout('@startuml\nstate S {\n  [*] --> A\n}\n@enduml')!;
    const { value, graphs } = withGraphs(() => makerOf(cap, 'S').getImage());
    expect(value).toBeInstanceOf(InnerStateAutonom);
    expect(graphs).toHaveLength(1);
    // The nested pass takes no dot strings: no `nodesep`/`ranksep` (`GroupMakerState.java:125`).
    expect([graphs[0]!.nodeSep, graphs[0]!.rankSep]).toEqual([undefined, undefined]);
  });

  it('answers a concurrent region its bare pass, and its composite a ConcurrentStates inside an InnerStateAutonom', () => {
    const cap = captureStateLayout('@startuml\nstate S {\n  state A\n  --\n  state B\n}\n@enduml')!;
    const diagram = cap.ast.diagram!;
    const s0 = diagram.groups().find((g) => g.getName() === 'S')!;
    const regions = diagram.getChildrenGroups(s0).filter((g) => g.getGroupType() === GroupType.CONCURRENT_STATE);
    // The first region's states stay in S; each later one is a CONCURRENT_STATE group (`CONC1`).
    expect(regions.map((r) => r.getName())).toEqual(['CONC1']);
    expect(
      withGraphs(() => new GroupMakerState(diagram, regions[0]!, stateCoreSeams(cap)).getImage()).value,
    ).toBeInstanceOf(SvekResult);
    setLayoutInputObserver(() => undefined);
    try {
      new CucaDiagramSimplifierState().simplify(diagram, stateCoreSeams(cap), DotMode.NORMAL);
    } finally {
      setLayoutInputObserver(undefined);
    }
    const s = diagram.leafs().find((e) => e.getName() === 'S')!;
    const image = s.getSvekImage();
    if (!(image instanceof InnerStateAutonom)) throw new Error('expected an InnerStateAutonom image');
    // `im` is private with no accessor: read through a structural view of the instance.
    expect((image as unknown as { im: unknown }).im).toBeInstanceOf(ConcurrentStates);
  });

  it('rejects a leaf, and a group type it does not make', () => {
    const cap = captureStateLayout('@startuml\nstate S {\n  state A\n}\n@enduml')!;
    const diagram = cap.ast.diagram!;
    const leaf = diagram.leafs().find((e) => e.getName() === 'A')!;
    const ofLeaf = (): GroupMakerState => new GroupMakerState(diagram, leaf, stateCoreSeams(cap));
    expect(ofLeaf).toThrow(IllegalArgumentException);
    expect(ofLeaf).toThrow('GroupMakerState of the leaf A');
    const group = diagram.groups()[0]!;
    // `groupType` is fixed at construction: rewrite the field to reach the `PACKAGE` arm.
    (group as unknown as { groupType: string }).groupType = GroupType.PACKAGE;
    const ofPackage = (): unknown => new GroupMakerState(diagram, group, stateCoreSeams(cap)).getImage();
    expect(ofPackage).toThrow(UnsupportedOperationException);
    expect(ofPackage).toThrow(/^PACKAGE$/);
  });
});

/** State goldens with a composite, and state's own passes for each. */
function compositeGoldens(): Array<{ slug: string; source: string }> {
  return readdirSync(GOLDENS)
    .filter((slug) => existsSync(join(GOLDENS, slug, 'svek-2.dot')))
    .map((slug) => ({ slug, source: readFileSync(join(GOLDENS, slug, 'input.puml'), 'utf8') }));
}

/** Slug → allowed node size drift (inches), the state DOT-parity gate's backlog. */
const SIZE_BACKLOG = sizeBacklogOf(JSON.parse(readFileSync(join(GOLDENS, 'size-backlog.json'), 'utf8')));

/** The backlog file's slug -> drift map, numeric entries only. */
function sizeBacklogOf(parsed: unknown): Record<string, number> {
  if (typeof parsed !== 'object' || parsed === null) throw new Error('size-backlog.json is not an object');
  const out: Record<string, number> = {};
  for (const [slug, drift] of Object.entries(parsed)) {
    // Non-numeric entries (the file's `_doc` note) are not slugs.
    if (typeof drift === 'number') out[slug] = drift;
  }
  return out;
}

/** A golden's `svek-N.dot` files in rank order. */
function svekFiles(slug: string): string[] {
  return readdirSync(join(GOLDENS, slug))
    .filter((f) => /^svek-\d+\.dot$/.test(f))
    .sort((a, b) => Number(/\d+/.exec(a)![0]) - Number(/\d+/.exec(b)![0]));
}

describe('GroupMakerState passes over the composite state goldens', () => {
  const goldens = compositeGoldens();
  let compared = 0;

  for (const { slug, source } of goldens) {
    it(`${slug}: each nested pass equals the jar's`, () => {
      const cap = captureStateLayout(source);
      if (cap === undefined) return;
      const diagram = cap.ast.diagram!;
      const { graphs } = withGraphs(() =>
        new CucaDiagramSimplifierState().simplify(diagram, stateCoreSeams(cap), DotMode.NORMAL),
      );
      const files = svekFiles(slug);
      expect(graphs.length, slug).toBe(files.length - 1);
      graphs.forEach((g, i) => {
        const golden = parseSvekDot(readFileSync(join(GOLDENS, slug, files[i]!), 'utf8'));
        const diff = compareStructural(golden, dotInputToStructural(g));
        expect(diff.structurallyEqual, `${slug} pass ${String(i + 1)}`).toBe(true);
        const nested = g.nodes.some((n) =>
          diagram
            .leafs()
            .find((e) => e.getUid() === n.id)
            ?.getSvekImage(),
        );
        if (!nested)
          expect(diff.maxSizeDeltaIn, `${slug} pass ${String(i + 1)} sizes`).toBeLessThanOrEqual(
            (SIZE_BACKLOG[slug] ?? 0) + 1e-6,
          );
      });
      compared++;
    });
  }

  it('compared composite goldens', () => {
    expect(goldens.length).toBeGreaterThan(80);
    expect(compared).toBeGreaterThan(80);
  });
});
