/**
 * The svek driver's module helpers, driven directly rather than only through the legacy activity layout suites:
 * `useSwimlanes`, `packageStyleOf`, `buildCluster`, `edgeInputsOf`, `clusterIdOf`, `printClusters`, `foldOpaleNote`
 * and `lightPaintOf`.
 */
import { describe, expect, it } from 'vitest';
import { LeafType } from '../../../../src/core/abel/LeafType.js';
import { LinkDecor } from '../../../../src/core/decoration/LinkDecor.js';
import { HColorGradient } from '../../../../src/core/klimt/color/HColorGradient.js';
import { HColorSimple } from '../../../../src/core/klimt/color/HColorSimple.js';
import { clusterIdOf, printClusters } from '../../../../src/core/svek/cluster-dot-string.js';
import { SvekTogethers } from '../../../../src/core/svek/svek-togethers.js';
import { CucaDiagramFileMakerSvek } from '../../../../src/core/svek/CucaDiagramFileMakerSvek.js';
import { foldOpaleNote } from '../../../../src/core/svek/graphviz-image-builder-opale.js';
import { lightPaintOf } from '../../../../src/core/svek/svek-edge-input.js';
import { buildCluster, packageStyleOf } from '../../../../src/core/svek/svek-result-cluster.js';
import { edgeInputsOf } from '../../../../src/core/svek/svek-result-edges.js';
import { useSwimlanes, type SvekSkinParam } from '../../../../src/core/svek/svek-skin-param.js';
import { SvekResult } from '../../../../src/core/svek/SvekResult.js';
import { drawnAt } from '../../../helpers/legacy-leaf-images.js';
import { parseThroughPreprocessor, SEAMS } from '../../../helpers/legacy-activity-dot.js';

const TWO_PARTITIONS = [
  '@startuml',
  'partition P1 {',
  '(*) --> "A"',
  '}',
  'partition P2 {',
  '"A" --> "B"',
  '}',
  '"B" --> (*)',
  '@enduml',
].join('\n');

const NOTED = ['@startuml', '(*) --> "A"', 'note right: hello', '"A" --> (*)', '@enduml'].join('\n');

/** The solved root pass of `source`: its diagram, the factory's registry, and the result. */
function passOf(source: string) {
  const diagram = parseThroughPreprocessor(source);
  const result = new CucaDiagramFileMakerSvek(diagram).getTextBlock(SEAMS);
  if (!(result instanceof SvekResult)) throw new Error('expected a solved svek pass');
  const factory = result.getDotStringFactory();
  return { diagram, factory, bibliotekon: factory.getBibliotekon() };
}

describe('useSwimlanes (SkinParam.java:870-875)', () => {
  it('is an activity diagram with swimlanes on, and nothing else', () => {
    expect(useSwimlanes('ACTIVITY', { swimlanes: () => true })).toBe(true);
    expect(useSwimlanes('ACTIVITY', { swimlanes: () => false })).toBe(false);
    expect(useSwimlanes('ACTIVITY', {})).toBe(false);
    expect(useSwimlanes('STATE', { swimlanes: () => true })).toBe(false);
  });
});

describe('packageStyleOf (SkinParam.java:819-826)', () => {
  const skinParamWith = (value: string | null) =>
    ({ getValue: (key: string) => (key === 'packagestyle' ? value : null) }) as unknown as SvekSkinParam;

  it('reads packageStyle trimmed and upper-cased, else FOLDER', () => {
    expect(packageStyleOf(skinParamWith(' rectangle '))).toBe('RECTANGLE');
    expect(packageStyleOf(skinParamWith('nonsense'))).toBe('FOLDER');
    expect(packageStyleOf(skinParamWith(null))).toBe('FOLDER');
  });

  it('reads `rect` as RECTANGLE (PackageStyle.java:62-64)', () => {
    expect(packageStyleOf(skinParamWith('rect'))).toBe('RECTANGLE');
    expect(packageStyleOf(skinParamWith('Rect'))).toBe('RECTANGLE');
  });
});

describe('clusterIdOf and printClusters (ClusterDotString.java:79-170)', () => {
  it('names each opened cluster by its 1-based allCluster position, as the DOT the factory laid out', () => {
    const { factory, bibliotekon } = passOf(TWO_PARTITIONS);
    const clusters = bibliotekon.allCluster();
    expect(clusters.map((cl) => clusterIdOf(bibliotekon, cl))).toEqual(['cluster1', 'cluster2']);
    expect(factory.getDotInput()!.clusters!.map((c) => c.id)).toEqual(['cluster1', 'cluster2']);
  });

  it('lists each cluster with its own nodes (the start is opened in P1), one level when nothing links to it', () => {
    const { diagram, bibliotekon } = passOf(TWO_PARTITIONS);
    const uidOf = (name: string) =>
      diagram
        .leafs()
        .find((e) => e.getName() === name)!
        .getUid();
    const { clusters, specialPoints } = printClusters({
      bibliotekon,
      diagramType: 'ACTIVITY',
      kermor: false,
      notes: { skinParam: diagram.getSkinParam(), stringBounder: SEAMS.stringBounder },
      togethers: new SvekTogethers(),
    });
    expect(clusters.map((c) => [c.id, c.nodeIds, c.innerMarginLevels, c.parentId])).toEqual([
      ['cluster1', [uidOf('start'), uidOf('A')], 1, undefined],
      ['cluster2', [uidOf('B')], 1, undefined],
    ]);
    expect(specialPoints).toEqual([]);
  });
});

describe('buildCluster (Cluster.java:298-372)', () => {
  it('draws the solved partition with its title', () => {
    const { diagram, bibliotekon } = passOf(TWO_PARTITIONS);
    const [first] = bibliotekon.allCluster();
    const svg = drawnAt(0, 0, (ug) => buildCluster(first!, 'ACTIVITY', diagram.getSkinParam()).drawU(ug));
    expect(svg).toContain('>P1</text>');
    expect(svg).not.toContain('>P2</text>');
  });
});

describe('edgeInputsOf', () => {
  it('builds one drawing input per line, in allLines order, named after the link ends', () => {
    const { diagram, bibliotekon } = passOf(TWO_PARTITIONS);
    const inputs = edgeInputsOf(bibliotekon, {
      diagramType: 'ACTIVITY',
      skinParam: diagram.getSkinParam(),
      stringBounder: SEAMS.stringBounder,
    });
    expect([...inputs.keys()]).toEqual(bibliotekon.allLines());
    expect([...inputs.values()].map((input) => [input.from, input.to])).toEqual([
      ['start', 'A'],
      ['A', 'B'],
      ['B', 'end'],
    ]);
  });
});

describe('foldOpaleNote (GraphvizImageBuilder.java:251-265)', () => {
  it('folds the one link of a note onto the note, and leaves a line alone when the other end has no node', () => {
    const { diagram, bibliotekon } = passOf(NOTED);
    const note = diagram.leafs().find((e) => e.getLeafType() === LeafType.NOTE)!;
    const noteLine = bibliotekon.allLines().find((line) => line.isLinkFromOrTo(note))!;
    expect(noteLine.isOpale()).toBe(true);

    const other = bibliotekon.allLines().find((line) => !line.isLinkFromOrTo(note))!;
    foldOpaleNote(other, bibliotekon, note, diagram.getRootGroup());
    expect(other.isOpale()).toBe(false);
  });

  // `solveLine` reads the type while the link is marked opale (`SvekEdge.java:729`, `Link.java:234-236`).
  it('builds a folded line`s extremities from no decor, and another line`s from its own', () => {
    const { diagram, bibliotekon } = passOf(NOTED);
    const note = diagram.leafs().find((e) => e.getLeafType() === LeafType.NOTE)!;
    const decorsOf = (fromNote: boolean) => {
      const type = bibliotekon
        .allLines()
        .find((line) => line.isLinkFromOrTo(note) === fromNote)!
        .getExtremityType();
      return [type.getDecor1(), type.getDecor2()];
    };
    expect(decorsOf(true)).toEqual([LinkDecor.NONE, LinkDecor.NONE]);
    expect(decorsOf(false)).toEqual([LinkDecor.ARROW, LinkDecor.NONE]);
  });
});

describe('lightPaintOf', () => {
  const RED = { r: 255, g: 0, b: 0, a: 255 };

  it('paints a resolved colour, a simple colour and a gradient; any other colour is a ClassCastException', () => {
    const red = HColorSimple.create(RED);
    expect(lightPaintOf(RED)).toBe(red.asPaint());
    expect(lightPaintOf(red)).toBe(red.asPaint());
    const gradient = new HColorGradient(red, HColorSimple.create({ r: 0, g: 0, b: 255, a: 255 }), '|');
    expect(lightPaintOf(gradient)).toEqual(gradient.asPaint());
    expect(() => lightPaintOf({})).toThrow(/^ClassCastException: a drawn colour/);
  });
});
