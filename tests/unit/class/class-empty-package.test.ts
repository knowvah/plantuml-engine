/**
 * Multi-line empty package/namespace collapse (mission A2, Group 5 —
 * "empty-package placeholder anchors", iteration 17).
 *
 * `class-namespace-decl.test.ts` covers the SAME-LINE case (`package X {}`,
 * `CommandPackageEmpty`/`CommandNamespaceEmpty` — collapsed immediately at
 * parse time by `collapseEmptyNamespace`). This file covers the MULTI-line
 * case (`package X {` … `}` on a later line), which upstream does not
 * distinguish from the same-line case at all: `GraphvizImageBuilder#printGroups`
 * (svek/GraphvizImageBuilder.java:460-475) mutes ANY still-empty
 * `GroupType.PACKAGE` to `LeafType.EMPTY_PACKAGE` at DOT-export time,
 * regardless of which source form produced the empty group.
 *
 * A plain multi-line `package`/`namespace` is deliberately NOT collapsed at
 * parse-time close (unlike a descriptive container, `rectangle`/`component`/…,
 * which is): a dotted namespace path can be REOPENED by a later block adding
 * real content under it (`namespace f1 {}` … `namespace f1.function { class
 * Fox }`), which would strand an eagerly-collapsed `f1` as a stray duplicate.
 * Core mutes it as it lays the page out (`GraphvizImageBuilder#printGroups`); this file reads what the solved pass
 * holds: an empty group is a node of leaf type `EMPTY_PACKAGE`, any other group a cluster.
 *
 * Fixtures verified against the oracle DOT (`dot-sync-report.ts --slug
 * <slug> class`):
 *  - daxeno-00-kasu166: two multi-line empty packages, one with a
 *    `<<Database>>` stereotype whose creole-decorated display
 *    (`<size:18>...</size>`) is used as the raw namespace id (no `as`
 *    alias) — the SAME chars `splitOnSeparator`'s decoration guard rejects
 *    when re-qualifying a classifier declared inside that namespace.
 *  - dojanu-92-vizo468: a plain multi-line empty package alongside two
 *    non-empty ones (regression check: siblings must be unaffected).
 *  - delasa-80-jusu462: a DOTTED empty package name (`X.siwd`) — the dot
 *    splits it into a 2-level chain via `intermediatePackages`; only the
 *    INNER level is empty, so it alone collapses to a leaf that becomes the
 *    OUTER level's sole member (the outer survives as a real 1-member
 *    cluster, matching oracle's `cluster51`/`cluster136`).
 *  - xitobu-41-lame230: a package literally named `package` (keyword
 *    collision check).
 *  - delano-03-xino845/faxoga-34-moja699/jabeme-35-logi109 (pre-existing
 *    ratchet fixtures, regression-tested here too): a namespace closed empty
 *    but reopened later with real content must NOT collapse.
 *
 * @see ~/git/plantuml/.../svek/GraphvizImageBuilder.java:460-475 (printGroups)
 * @see ~/git/plantuml/.../svek/image/EntityImageEmptyPackage.java
 */
import { describe, it, expect } from 'vitest';
import { parseClass } from './parse-helper.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import { MAGIC_SEPARATOR } from '../../../src/core/plasma/Plasma.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { classClusters } from '../../helpers/class-clusters.js';
import { layoutClass, type ClassLeafGeo } from '../../helpers/class-layout.js';
import { entityView } from '../../helpers/class-view.js';

function parse(source: string): ReturnType<typeof parseClass> {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const block: UmlSource = { lines, type: 'class' };
  return parseClass(block);
}

const dotted = (qualifiedName: string): string => qualifiedName.split(MAGIC_SEPARATOR).join('.');

/** What core lays `source` out as: each node by its qualified name, and the names of the clusters. */
function laidOut(source: string): { leaves: Map<string, ClassLeafGeo>; clusters: string[] } {
  const geo = layoutClass(parse(source), defaultTheme, new DeterministicMeasurer());
  return {
    leaves: new Map(geo.leaves.map((leaf) => [dotted(leaf.entity.getQuark().getQualifiedName()), leaf])),
    clusters: classClusters(geo)
      .map((cluster) => dotted(cluster.id))
      .sort(),
  };
}

/** The leaf type of each node, by its name. */
function leafTypes(leaves: ReadonlyMap<string, ClassLeafGeo>): Record<string, LeafType | undefined> {
  return Object.fromEntries([...leaves].map(([name, leaf]) => [name, leaf.entity.getLeafType()]));
}

describe('multi-line empty package/namespace collapse', () => {
  it('parseClass alone leaves a plain multi-line empty package as an open namespace', () => {
    // Collapsing this early (before the whole diagram is known) is the bug
    // this fix avoids reintroducing — see the reopening tests below.
    const ast = parse(`
      package foo {
      }
      class qux
    `);
    expect(ast.namespaces.map((n) => n.id)).toEqual(['foo']);
    expect(ast.classifiers.map((c) => c.id)).toEqual(['qux']);
  });

  it('core mutes a plain multi-line empty package to a leaf (GraphvizImageBuilder.java:460-475)', () => {
    const { leaves, clusters } = laidOut(`
      package foo {
      }
      class qux
    `);
    expect(clusters).toEqual([]);
    expect(leafTypes(leaves)).toEqual({ foo: LeafType.EMPTY_PACKAGE, qux: LeafType.CLASS });
  });

  it('mutes a plain multi-line empty namespace the same way', () => {
    const { leaves, clusters } = laidOut(`
      namespace bar {
      }
      class qux
    `);
    expect(clusters).toEqual([]);
    expect(leafTypes(leaves)).toEqual({ bar: LeafType.EMPTY_PACKAGE, qux: LeafType.CLASS });
  });

  // dojanu-92-vizo468: an empty package alongside non-empty siblings.
  it('leaves non-empty sibling packages as clusters (dojanu-92-vizo468)', () => {
    const { leaves, clusters } = laidOut(`
      package p1 {
        class Foo1
      }
      package p2 {
        class Foo2
      }
      package p3 {
      }
    `);
    // p1/p2 survive as clusters; p3 is a leaf.
    expect(clusters).toEqual(['p1', 'p2']);
    expect(leafTypes(leaves)).toEqual({
      'p1.Foo1': LeafType.CLASS,
      'p2.Foo2': LeafType.CLASS,
      p3: LeafType.EMPTY_PACKAGE,
    });
  });

  // daxeno-00-kasu166: stereotyped empty package whose display (no `as`
  // alias, so the raw quoted text IS the id) carries creole markup.
  it('mutes an empty stereotyped package with a creole-decorated display (daxeno-00-kasu166)', () => {
    const { leaves, clusters } = laidOut(`
      package "<size:18>styled</size>\\nshould be styled" <<Database>> {
      }
      class qux
    `);
    expect(clusters).toEqual([]);
    const [styled] = [...leaves.values()].filter((leaf) => leaf.entity.getLeafType() === LeafType.EMPTY_PACKAGE);
    // `Display.getWithNewlines` (`CommandPackage.java:182-183` at `gotoGroup`): the `\n` escape is a real newline
    // before the leaf is sized -- jar-verified byte-exact on daxeno-00 (1.575694x0.847222in).
    expect([...styled!.entity.getDisplay()].map(String)).toEqual(['<size:18>styled</size>', 'should be styled']);
  });

  // daxeno-00-kasu166: a SECOND, non-empty stereotyped package whose id also
  // carries creole markup — its member must still resolve into it (not be
  // dropped by `splitOnSeparator`'s decoration guard misfiring on the
  // package's own raw display). No collapse involved — checked on the raw
  // parse output.
  it('registers a member declared inside a creole-decorated non-empty package (daxeno-00-kasu166)', () => {
    const ast = parse(`
      package "<size:18>styled2</size>\\nshould be styled" <<Database>> {
      class foo
      }
    `);
    expect(ast.namespaces).toHaveLength(1);
    const ns = ast.namespaces[0]!;
    expect(ns.classifiers).toHaveLength(1);
    const foo = ast.classifiers.find((c) => c.id === ns.classifiers[0]);
    expect(foo).toBeDefined();
    expect(entityView(foo!).namespace).toBe(ns.id);
    expect(foo!.display).toBe('foo');
  });

  // delasa-80-jusu462: a dotted package name splits into a 2-level chain;
  // only the inner level is declared empty, so only it collapses — the
  // outer level survives as a real 1-member cluster.
  it('mutes only the empty inner level of a dotted package name (delasa-80-jusu462)', () => {
    const { leaves, clusters } = laidOut(`
      package pdwzmyysm_abstract.siwd {
      }
    `);
    // The outer group survives with exactly one member: the muted inner "siwd" level.
    expect(clusters).toEqual(['pdwzmyysm_abstract']);
    expect(leafTypes(leaves)).toEqual({ 'pdwzmyysm_abstract.siwd': LeafType.EMPTY_PACKAGE });
  });

  // xitobu-41-lame230: a package literally named `package` (keyword
  // collision) alongside a top-level class.
  it('mutes an empty package literally named "package" (xitobu-41-lame230)', () => {
    const { leaves, clusters } = laidOut(`
      package package {
      }
      class foo
    `);
    expect(clusters).toEqual([]);
    expect(leafTypes(leaves)).toEqual({ foo: LeafType.CLASS, package: LeafType.EMPTY_PACKAGE });
  });

  // Regression: a descriptive container (rectangle/component/…) still
  // collapses (and carries its USymbol) at parse-time close — unaffected by
  // moving the plain-namespace case to the layout-boundary pass.
  it('still attaches the USymbol to an empty multi-line descriptive container', () => {
    const ast = parse(`
      rectangle "R" as r {
      }
    `);
    expect(ast.namespaces).toHaveLength(0);
    const r = ast.classifiers.find((c) => c.id === 'r');
    expect(r?.kind).toBe('descriptive');
    expect(entityView(r)?.usymbol).toBe('rectangle');
  });

  // delano-03-xino845 / faxoga-34-moja699 / jabeme-35-logi109: a namespace closed empty is no leaf when a LATER
  // block reopens it with real content.
  describe('reopened-namespace safety (delano-03-xino845 pattern)', () => {
    it('does not mute a namespace later reopened with a nested non-empty child', () => {
      const { leaves, clusters } = laidOut(`
        namespace f1 {
        }
        namespace f1.function {
          class Fox
        }
      `);
      expect(clusters).toEqual(['f1', 'f1.function']);
      expect(leafTypes(leaves)).toEqual({ 'f1.function.Fox': LeafType.CLASS });
    });

    it('does not mute when the reopen is itself empty at first, then filled (faxoga-34-moja699)', () => {
      const { leaves, clusters } = laidOut(`
        namespace f1 {
        }
        namespace f1.function {
        }
        namespace f1.function {
          class Fox
        }
      `);
      expect(clusters).toEqual(['f1', 'f1.function']);
      expect(leafTypes(leaves)).toEqual({ 'f1.function.Fox': LeafType.CLASS });
    });
  });
});
