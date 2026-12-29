/**
 * T6 proof obligation (`plans/namespace-cluster-box/decisions.md#3`): an
 * empty `package`/`namespace` must never reach the CLUSTER box-drawing path
 * (`renderNamespace` / `renderNamespaceFolder` / `renderNamespaceRect`,
 * fed by `class-svek-read.ts`'s `NamespaceGeo[]`). It must instead be
 * collapsed by `collapseEmptyNamespacesFinal` (`class-namespace.ts`) into a
 * `kind: 'descriptive'`, `usymbol: undefined` leaf classifier
 * (`Classifier.collapsedGroup`) that draws through the SEPARATE
 * `renderEmptyPackageLeaf` -> `renderEmptyPackageIcon` path
 * (`renderer.ts`/`class-namespace-shape.ts`), with its own
 * `measureEmptyPackageLeafDim` footprint — never `NAMESPACE_SIDE_PADDING`/
 * `NAMESPACE_TOP_EXTRA` (retired this task as dead code: nothing read them
 * for geometry after T5's rewrite).
 *
 * Core mutes the group itself (`GraphvizImageBuilder#printGroups`), so it lays out no cluster for it.
 */
import { EntityImageEmptyPackage } from '../../../src/core/svek/image/EntityImageEmptyPackage.js';
import { classClusters } from '../../helpers/class-clusters.js';
import { describe, it, expect } from 'vitest';
import { parseClass } from './parse-helper.js';
import { layoutClass, classifierLeaves } from '../../../src/diagrams/class/layout.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { FormulaMeasurer } from '../../../src/core/measurer.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';
import { leafId } from '../../helpers/class-view.js';

function parse(source: string): ReturnType<typeof parseClass> {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const block: UmlSource = { lines, type: 'class' };
  return parseClass(block);
}

// Multi-line `package Empty { }` -- deliberately NOT the same-line `X {}`
// form, so the emptiness survives parsing and is only resolved by
// `layoutClass`'s internal `collapseEmptyNamespacesFinal` call (the
// reopen-safe collapse this proof targets), matching `collapseEmptyNamespace`'s
// own doc comment on why the two collapse sites exist.
const SOURCE = `
  package Full {
  class A
  }
  package Empty {
  }
  class B
  A --> B
`;

describe('T6: an empty package never draws a cluster box with no cluster', () => {
  const measurer = new FormulaMeasurer();

  it('collapseEmptyNamespacesFinal removes Empty from ast.namespaces, keeps Full', () => {
    const geo = layoutClass(parse(SOURCE), defaultTheme, measurer);
    expect(classClusters(geo).map((n) => n.id)).toEqual(['Full']);
  });

  it('Empty becomes a leaf classifier core draws, at the size of its `EntityImageEmptyPackage`', () => {
    const geo = layoutClass(parse(SOURCE), defaultTheme, measurer);
    const emptyLeaf = classifierLeaves(geo.leaves).find((c) => leafId(c) === 'Empty');
    expect(emptyLeaf).toBeDefined();
    const { coreLeaf } = emptyLeaf!;
    expect(coreLeaf?.image).toBeInstanceOf(EntityImageEmptyPackage);
    expect([emptyLeaf!.width, emptyLeaf!.height]).toEqual([coreLeaf.width, coreLeaf.height]);
    // Never a cluster too: that would mean it reached `Cluster#drawU`.
    expect(classClusters(geo).some((n) => n.id === 'Empty')).toBe(false);
  });

  it('Full gets a cluster box, is not also a leaf classifier', () => {
    const geo = layoutClass(parse(SOURCE), defaultTheme, measurer);
    expect(classClusters(geo).some((n) => n.id === 'Full')).toBe(true);
    expect(classifierLeaves(geo.leaves).some((c) => leafId(c) === 'Full')).toBe(false);
  });
});

describe('T6: byte-level render proof -- Empty draws the small leaf icon, not a cluster', () => {
  const svg = renderSync(`@startuml\n${SOURCE}\n@enduml`, { measurer: new DeterministicMeasurer() });

  it('draws exactly one <g class="cluster"> element (Full only)', () => {
    expect(svg.match(/<g class="cluster"/g)).toHaveLength(1);
    expect(svg).toContain('data-qualified-name="Full"');
  });

  it(
    'draws Empty as a standalone leaf-icon <path>, with the `EntityImageEmptyPackage` look (filled, stroke 0.5) -- ' +
      'NOT the cluster\'s (fill="none", stroke-width 1.5)',
    () => {
      // cdd3-T14 (E1-1): Empty is the root's muted EMPTY_PACKAGE, printed in
      // `printGroups` BEFORE the unpackaged `B` (GraphvizImageBuilder.java
      // :226-227,416-418), so graphviz places it LEFT. Jar-verified via
      // scripts/oracle-render.sh on this exact source: svek-1.dot sh0011 =
      // Empty (width 0.828299), sh0012 = B; in.svg `<text x="10" ...>Empty`.
      expect(svg).toContain(
        'd="M8.5,39 L49.138,39 A3.75,3.75 0 0 1 51.638,41.5 L58.638,59 L63.138,59 A2.5,2.5 0 0 1 65.638,61.5 ' +
          'L65.638,84.5 A2.5,2.5 0 0 1 63.138,87 L8.5,87 A2.5,2.5 0 0 1 6,84.5 L6,41.5 A2.5,2.5 0 0 1 8.5,39" ' +
          'style="stroke:#181818;stroke-width:0.5;" fill="#F1F1F1"',
      );
      expect(svg).toContain(
        '<text x="10" y="51.889" fill="#000" font-size="14" textLength="39.638" font-weight="700">Empty</text>',
      );
    },
  );

  it('the Empty leaf path is NOT nested inside a <g class="cluster"> wrapper', () => {
    const clusterOpen = svg.indexOf('<g class="cluster"');
    const clusterClose = svg.indexOf('</g>', clusterOpen);
    const emptyPathIdx = svg.indexOf('63.138,87 L8.5,87');
    expect(emptyPathIdx).toBeGreaterThan(clusterClose);
  });
});
