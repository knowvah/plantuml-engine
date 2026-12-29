/**
 * Unit tests for the class diagram layout engine.
 *
 * layoutClass is synchronous — no async setup required.
 */

import { EntityImageNote } from '../../../src/core/svek/image/EntityImageNote.js';
import { classClusters } from '../../helpers/class-clusters.js';
import { describe, it, expect } from 'vitest';
import { classifierLeaves, noteLeaves } from '../../../src/diagrams/class/layout.js';
import type { RelationshipType } from '../../../src/diagrams/class/ast.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { FormulaMeasurer } from '../../../src/core/measurer.js';
import type { DotInputGraph } from '../../../src/core/graph-layout.js';
import { Ports } from '../../../src/core/svek/Ports.js';
import { parseClassLines } from '../../helpers/class-parse.js';
import {
  asParsed,
  classGraphOf,
  layoutAst as layoutClass,
  solvedLinks,
  type WrittenAST,
} from '../../helpers/class-solved.js';

const measurer = new FormulaMeasurer();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Return true when two axis-aligned rectangles overlap. */
function overlaps(
  aX: number,
  aY: number,
  aW: number,
  aH: number,
  bX: number,
  bY: number,
  bW: number,
  bH: number,
): boolean {
  return aX < bX + bW && aX + aW > bX && aY < bY + bH && aY + aH > bY;
}

/** Build a minimal WrittenAST with no relationships or namespaces. */
function makeAST(overrides?: Partial<WrittenAST>): WrittenAST {
  return {
    classifiers: [],
    relationships: [],
    namespaces: [],
    notes: [],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Acceptance criterion 6: empty AST
// ---------------------------------------------------------------------------

describe('layoutClass — empty AST', () => {
  it('resolves without error', () => {
    const result = layoutClass(makeAST(), defaultTheme, measurer);
    expect(result).toBeDefined();
  });

  it('returns empty classifiers array', () => {
    const result = layoutClass(makeAST(), defaultTheme, measurer);
    expect(classifierLeaves(result.leaves)).toEqual([]);
  });

  it('returns empty edges array', () => {
    const result = layoutClass(makeAST(), defaultTheme, measurer);
    expect(solvedLinks(result)).toEqual([]);
  });

  it('returns empty namespaces array', () => {
    const result = layoutClass(makeAST(), defaultTheme, measurer);
    expect(classClusters(result)).toEqual([]);
  });

  // T3a (empty-diagram-simple-empty-body, diagnosis/S4-style.md): upstream
  // `GraphvizImageBuilder.buildImage:211-212` returns a 10x10
  // `EntityImageSimpleEmpty` for a 0-entity diagram
  // (`GraphvizImageBuilder.java:168-169` "return new XDimension2D(10,
  // 10);"), NOT a 0x0 body -- the port previously returned 0x0 here
  // (`unknown/lavoke-68-lezi492`, `unknown/sufura-56-muke185`: jar
  // `svg/@width`/`@height` = 16, the port's own no-chrome margin recipe
  // applied to 10x10: `10 + 5 -> floor(15 + 1) = 16`).
  it('totalWidth is 16 (10 raw + 5 right margin, ensureVisible +1 truncation)', () => {
    const result = layoutClass(makeAST(), defaultTheme, measurer);
    expect(result.totalWidth).toBe(16);
  });

  it('totalHeight is 16 (10 raw + 5 bottom margin, ensureVisible +1 truncation)', () => {
    const result = layoutClass(makeAST(), defaultTheme, measurer);
    expect(result.totalHeight).toBe(16);
  });

  it('rawWidth/rawHeight are the PRE-margin 10x10 ink box (chrome centers against these)', () => {
    const result = layoutClass(makeAST(), defaultTheme, measurer);
    expect(result.rawWidth).toBe(10);
    expect(result.rawHeight).toBe(10);
  });
});

// ---------------------------------------------------------------------------
// Graph-attribute parity (ADR-6): oracle svek emits nodesep=0.486111in (35px)
// and ranksep=0.833333in (60px). The class layout must feed those exact values
// so the emitted DOT's nodesep/ranksep match — this alone lifts ~471 fixtures
// past the nodesepOk gate.
// ---------------------------------------------------------------------------

describe('layoutClass — graph-attr parity (ADR-6)', () => {
  const ast: WrittenAST = makeAST({
    classifiers: [
      { id: 'A', display: 'A', kind: 'class', typeParams: [], members: [] },
      { id: 'B', display: 'B', kind: 'class', typeParams: [], members: [] },
    ],
    relationships: [{ from: 'A', to: 'B', type: 'extension' }],
  });

  it('feeds nodeSep=35 and rankSep=60 into the DOT input graph', () => {
    const captured = classGraphOf(ast, defaultTheme, measurer);
    expect(captured).toBeDefined();
    // 35/72 = 0.486111in, 60/72 = 0.833333in — the oracle svek defaults.
    expect(captured.nodeSep).toBe(35);
    expect(captured.rankSep).toBe(60);
  });
});

describe('layoutClass — edge label attributes (labelOk)', () => {
  const ast: WrittenAST = makeAST({
    classifiers: [
      { id: 'A', display: 'A', kind: 'class', typeParams: [], members: [] },
      { id: 'B', display: 'B', kind: 'class', typeParams: [], members: [] },
    ],
    relationships: [
      { from: 'A', to: 'B', type: 'association', label: 'uses', fromMultiplicity: '1', toMultiplicity: '0..*' },
    ],
  });

  it('emits label + tail/head label sizes from label and multiplicities', () => {
    const captured = classGraphOf(ast, defaultTheme, measurer);
    const attrs = captured.edges[0]!.attributes!;
    expect(attrs.label).toBe('uses');
    expect(attrs.labelWidth).toBeGreaterThan(0);
    expect(attrs.tailLabelWidth).toBeGreaterThan(0); // fromMultiplicity '1'
    expect(attrs.headLabelWidth).toBeGreaterThan(0); // toMultiplicity '0..*'
  });
});

describe('layoutClass — qualifier/port nodes render as plaintext (shapeOk)', () => {
  function captureNodes(ast: WrittenAST) {
    const captured = classGraphOf(ast, defaultTheme, measurer);
    return captured.nodes;
  }

  it('a qualified-association target is a plaintext shield (not a port)', () => {
    const ast = makeAST({
      classifiers: [
        { id: 'A', display: 'A', kind: 'class', typeParams: [], members: [] },
        { id: 'B', display: 'B', kind: 'class', typeParams: [], members: [] },
      ],
      relationships: [{ from: 'A', to: 'B', type: 'association', toQualifier: 'Q' }],
    });
    const b = captureNodes(ast).find((n) => n.id === 'B');
    expect(b?.shape).toBe('plaintext');
    expect(b?.isPort).toBeUndefined();
  });

  it('a ::member port target is a row-port table, NOT the PORTIN/PORTOUT ":P" compass shield', () => {
    // T8/ADR-2 (SI17 T2): this assertion PREVIOUSLY encoded the T8-flagged
    // WRONG mechanism -- `isPort: true` borrows the PORTIN/PORTOUT ":P"
    // compass shield for a plain `::member` target. Upstream's
    // `Link.getEntityPort` discriminates on the TARGET leaf's OWN
    // `EntityPosition.usePortP()` (`abel/Link.java:227-231`); a class-family
    // `::member` target is EntityPosition.NORMAL and takes the md5 row-port
    // suffix instead (`class-port-rows.ts#classPorts`),
    // never ":P". `B` declares no members, so its election elects nothing --
    // ADR-4 still flips the shape because `m` was DECLARED as a port name,
    // independent of whether any row won it (`bicabi-42-coto932`'s
    // zero-election control emits the identical shape+empty-portRows pair).
    const ast = makeAST({
      classifiers: [
        { id: 'A', display: 'A', kind: 'class', typeParams: [], members: [] },
        { id: 'B', display: 'B', kind: 'class', typeParams: [], members: [] },
      ],
      relationships: [{ from: 'A', to: 'B', type: 'association', toPort: 'm' }],
    });
    const b = captureNodes(ast).find((n) => n.id === 'B');
    expect(b?.shape).toBe('plaintext');
    expect(b?.isPort).toBeUndefined();
    expect(b?.portRows).toEqual([]);
  });

  it('a plain classifier stays rect (shape unset)', () => {
    // second classifier keeps the diagram off the T5 degenerate path
    // (isDegeneratedWithFewEntities(1) skips DOT for a lone leaf)
    const ast = makeAST({
      classifiers: [
        { id: 'A', display: 'A', kind: 'class', typeParams: [], members: [] },
        { id: 'Other', display: 'Other', kind: 'class', typeParams: [], members: [] },
      ],
      relationships: [],
    });
    expect(captureNodes(ast).find((n) => n.id === 'A')?.shape).toBe('rect');
  });

  it('an association classifier (<> name) renders as a diamond', () => {
    // second classifier keeps the diagram off the T5 degenerate path
    const ast = makeAST({
      classifiers: [
        { id: 'd', display: 'd', kind: 'association', typeParams: [], members: [] },
        { id: 'Other', display: 'Other', kind: 'class', typeParams: [], members: [] },
      ],
      relationships: [],
    });
    expect(captureNodes(ast).find((n) => n.id === 'd')?.shape).toBe('diamond');
  });
});

// ---------------------------------------------------------------------------
// T2 (SI17): class `::member` port rows wired end-to-end through
// layoutClass -- reproduces T0's jar-verified oracle table
// (plans/si17-class-row-ports/decision-journal.md) through the REAL
// measured pipeline (defaultTheme + FormulaMeasurer), not just the pure
// `classPorts` function T1's own tests already cover
// (tests/unit/class/class-port-rows.test.ts).
// ---------------------------------------------------------------------------

describe('layoutClass — class ::member port rows wired end-to-end (T2, SI17)', () => {
  // T0 oracle: `dimHeader.getHeight()` for a plain single-line class header
  // at default font (decision-journal.md's T0 entry).
  const HEADER_HEIGHT = 32;
  // T0 oracle: a single-line member row at default font.
  const ROW_HEIGHT = 14;

  function captureGraph(ast: WrittenAST): DotInputGraph {
    const captured = classGraphOf(ast, defaultTheme, measurer);
    return captured;
  }

  it('dekaba-54-fafi485: one elected member -> band at headerHeight+margin (36/14)', () => {
    const ast = makeAST({
      classifiers: [
        {
          id: 'A',
          display: 'A',
          kind: 'class',
          typeParams: [],
          members: [
            { visibility: '+', name: 'ID', type: 'int', isStatic: false, isAbstract: false },
            { visibility: '+', name: 'OSM_ID', type: 'int', isStatic: false, isAbstract: false },
            { visibility: '+', name: 'OtherID', type: 'int', isStatic: false, isAbstract: false },
          ],
        },
        { id: 'B', display: 'B', kind: 'class', typeParams: [], members: [] },
      ],
      relationships: [{ from: 'A', to: 'B', type: 'association', fromPort: 'ID' }],
    });
    const g = captureGraph(ast);
    const a = g.nodes.find((n) => n.id === 'A');
    expect(a?.shape).toBe('plaintext');
    expect(a?.isPort).toBeUndefined();
    expect(a?.portRows).toEqual([
      { id: Ports.encodePortNameToId('ID'), position: HEADER_HEIGHT + 4, height: ROW_HEIGHT },
    ]);
    // ADR-3: the edge's OWN endpoint carries the SAME md5 suffix, unconditionally.
    const edge = g.edges[0]!;
    expect(edge.attributes?.tailport).toBe(Ports.encodePortNameToId('ID'));
  });

  it('xefeme-77-fagu709: two classes, one elected member each -> both bands at 36/14', () => {
    const ast = makeAST({
      classifiers: [
        {
          id: 'Foo',
          display: 'Foo',
          kind: 'class',
          typeParams: [],
          members: [
            { visibility: '+', name: 'field1', isStatic: false, isAbstract: false },
            { visibility: '+', name: 'field2', isStatic: false, isAbstract: false },
          ],
        },
        {
          id: 'Bar',
          display: 'Bar',
          kind: 'class',
          typeParams: [],
          members: [{ visibility: '+', name: 'field3', isStatic: false, isAbstract: false }],
        },
      ],
      relationships: [{ from: 'Foo', to: 'Bar', type: 'association', fromPort: 'field1', toPort: 'field3' }],
    });
    const g = captureGraph(ast);
    const foo = g.nodes.find((n) => n.id === 'Foo');
    const bar = g.nodes.find((n) => n.id === 'Bar');
    expect(foo?.portRows).toEqual([
      { id: Ports.encodePortNameToId('field1'), position: HEADER_HEIGHT + 4, height: ROW_HEIGHT },
    ]);
    expect(bar?.portRows).toEqual([
      { id: Ports.encodePortNameToId('field3'), position: HEADER_HEIGHT + 4, height: ROW_HEIGHT },
    ]);
    const edge = g.edges[0]!;
    expect(edge.attributes?.tailport).toBe(Ports.encodePortNameToId('field1'));
    expect(edge.attributes?.headport).toBe(Ports.encodePortNameToId('field3'));
  });

  it('bicabi-42-coto932 control: a declared port name with zero declared members -> [] bands, still plaintext', () => {
    // No `class Gtk { }` body at all -- portShortNames.size > 0 (ADR-4) still
    // flips the shape, but classPorts has no compartments to elect from.
    const ast = makeAST({
      classifiers: [
        { id: 'MainWindow', display: 'MainWindow', kind: 'class', typeParams: [], members: [] },
        { id: 'Gtk', display: 'Gtk', kind: 'class', typeParams: [], members: [] },
      ],
      relationships: [{ from: 'MainWindow', to: 'Gtk', type: 'extension', toPort: 'Window' }],
    });
    const g = captureGraph(ast);
    const gtk = g.nodes.find((n) => n.id === 'Gtk');
    expect(gtk?.shape).toBe('plaintext');
    expect(gtk?.isPort).toBeUndefined();
    expect(gtk?.portRows).toEqual([]);
    // ADR-3: the edge still carries the suffix -- graphviz tolerates a
    // dangling port; no "only if a matching row exists" guard.
    const edge = g.edges[0]!;
    expect(edge.attributes?.headport).toBe(Ports.encodePortNameToId('Window'));
  });

  it('a genuine PORTIN leaf target still gets the ":P" compass shield (isPort), unaffected by ADR-2', () => {
    const g = captureGraph(
      parseClassLines('allowmixing', 'component X {', 'portin Entry', '}', 'class A', 'A --> Entry'),
    );
    const entry = g.nodes.find((n) => n.id === 'X.Entry');
    expect(entry?.shape).toBe('plaintext');
    expect(entry?.isPort).toBe(true);
    expect(entry?.portRows).toBeUndefined();
  });
});

describe('layoutClass — package used as a relationship endpoint (zaent anchor)', () => {
  // package P { class C } ; P --> X  →  no P node; a point anchor in P's cluster;
  // the edge routes P→anchor.
  const ast: WrittenAST = makeAST({
    classifiers: [
      { id: 'P', display: 'P', kind: 'class', typeParams: [], members: [] },
      { id: 'C', display: 'C', kind: 'class', typeParams: [], members: [], namespace: 'P' },
      { id: 'X', display: 'X', kind: 'class', typeParams: [], members: [] },
    ],
    namespaces: [{ id: 'P', display: 'P', classifiers: ['C'] }],
    relationships: [{ from: 'P', to: 'X', type: 'association' }],
  });

  function capture() {
    return classGraphOf(ast, defaultTheme, measurer);
  }

  it('suppresses the package node and adds a point anchor routed by the edge', () => {
    const g = capture();
    expect(g.nodes.find((n) => n.id === 'P')).toBeUndefined();
    const anchor = g.nodes.find((n) => n.shape === 'point');
    expect(anchor).toBeDefined();
    // the P--X edge now starts at the anchor, not P
    const edge = g.edges.find((e) => e.to === 'X');
    expect(edge?.from).toBe(anchor!.id);
    // the anchor is a member of P's cluster
    expect(g.clusters?.[0]?.nodeIds).toContain(anchor!.id);
  });

  // G2 N18: the anchor is a REAL dot-laid-out node occupying a rank slot
  // above the classifier -- the namespace footprint must enclose it, not
  // just `ns.classifiers` (ledger.md N17/N18's 41px vs 33px pair).
  it("folds the anchor's own dot position into the namespace footprint (N18)", () => {
    /** How far the cluster's top is above its classifier. */
    const headroom = (of: WrittenAST): number => {
      const result = layoutClass(of, defaultTheme, measurer);
      const cluster = classClusters(result).find((n) => n.id === 'P')!;
      return classifierLeaves(result.leaves).find((c) => c.id === 'P.C')!.y - cluster.y;
    };
    // The anchor sits a rank above the classifier, so the cluster reaches higher than it does with no anchor.
    expect(headroom(ast)).toBeGreaterThan(headroom({ ...ast, relationships: [] }));
  });
});

// ---------------------------------------------------------------------------
// Acceptance criterion 1: 3 classes with 2 relationships — all geo positive
// ---------------------------------------------------------------------------

describe('layoutClass — 3 classes with 2 relationships', () => {
  const ast: WrittenAST = makeAST({
    classifiers: [
      {
        id: 'Animal',
        display: 'Animal',
        kind: 'class',
        typeParams: [],
        members: [{ visibility: '+', name: 'name', type: 'String', isStatic: false, isAbstract: false }],
      },
      {
        id: 'Dog',
        display: 'Dog',
        kind: 'class',
        typeParams: [],
        members: [],
      },
      {
        id: 'Cat',
        display: 'Cat',
        kind: 'class',
        typeParams: [],
        members: [],
      },
    ],
    relationships: [
      { from: 'Dog', to: 'Animal', type: 'extension' },
      { from: 'Cat', to: 'Animal', type: 'extension' },
    ],
  });

  it('all ClassifierGeo entries have positive width', () => {
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(classifierLeaves(result.leaves)).toHaveLength(3);
    for (const geo of classifierLeaves(result.leaves)) {
      expect(geo.width).toBeGreaterThan(0);
    }
  });

  it('all ClassifierGeo entries have positive height', () => {
    const result = layoutClass(ast, defaultTheme, measurer);
    for (const geo of classifierLeaves(result.leaves)) {
      expect(geo.height).toBeGreaterThan(0);
    }
  });

  it('solves 2 links', () => {
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(solvedLinks(result)).toHaveLength(2);
  });

  it('totalWidth is positive', () => {
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(result.totalWidth).toBeGreaterThan(0);
  });

  it('totalHeight is positive', () => {
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(result.totalHeight).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// Acceptance criterion 2: two unrelated classes do not overlap
// ---------------------------------------------------------------------------

describe('layoutClass — two unrelated classes do not overlap', () => {
  const ast: WrittenAST = makeAST({
    classifiers: [
      {
        id: 'Foo',
        display: 'Foo',
        kind: 'class',
        typeParams: [],
        members: [],
      },
      {
        id: 'Bar',
        display: 'Bar',
        kind: 'class',
        typeParams: [],
        members: [],
      },
    ],
  });

  it('bounding boxes do not intersect', () => {
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(classifierLeaves(result.leaves)).toHaveLength(2);
    const a = classifierLeaves(result.leaves)[0]!;
    const b = classifierLeaves(result.leaves)[1]!;
    expect(overlaps(a.x, a.y, a.width, a.height, b.x, b.y, b.width, b.height)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Acceptance criterion 3: class with 5 members — height > 5 × memberRowHeight
// ---------------------------------------------------------------------------

describe('layoutClass — class with 5 members', () => {
  const ast: WrittenAST = makeAST({
    classifiers: [
      {
        id: 'Rich',
        display: 'Rich',
        kind: 'class',
        typeParams: [],
        members: [
          { visibility: '+', name: 'a', type: 'int', isStatic: false, isAbstract: false },
          { visibility: '+', name: 'b', type: 'int', isStatic: false, isAbstract: false },
          { visibility: '+', name: 'c', type: 'int', isStatic: false, isAbstract: false },
          { visibility: '+', name: 'd', type: 'int', isStatic: false, isAbstract: false },
          { visibility: '+', name: 'e', type: 'int', isStatic: false, isAbstract: false },
        ],
      },
    ],
  });

  it('height is greater than 5 × memberRowHeight', () => {
    const memberRowHeight = defaultTheme.fontSize * 1.4;
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(classifierLeaves(result.leaves)).toHaveLength(1);
    expect(classifierLeaves(result.leaves)[0]!.height).toBeGreaterThan(5 * memberRowHeight);
  });
});

// ---------------------------------------------------------------------------
// Acceptance criterion 4: namespace containing 2 classes — NamespaceGeo encompasses children
// ---------------------------------------------------------------------------

describe('layoutClass — namespace containing 2 classes', () => {
  const ast: WrittenAST = makeAST({
    classifiers: [
      {
        id: 'Alpha',
        display: 'Alpha',
        kind: 'class',
        typeParams: [],
        members: [],
        namespace: 'NS',
      },
      {
        id: 'Beta',
        display: 'Beta',
        kind: 'class',
        typeParams: [],
        members: [],
        namespace: 'NS',
      },
    ],
    namespaces: [{ id: 'NS', display: 'MyNamespace', classifiers: ['Alpha', 'Beta'] }],
  });

  it('returns 1 cluster', () => {
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(classClusters(result)).toHaveLength(1);
  });

  it('the cluster has positive dimensions', () => {
    const result = layoutClass(ast, defaultTheme, measurer);
    const ns = classClusters(result)[0]!;
    expect(ns.width).toBeGreaterThan(0);
    expect(ns.height).toBeGreaterThan(0);
  });

  it('both ClassifierGeo positions are inside the cluster bounds', () => {
    const result = layoutClass(ast, defaultTheme, measurer);
    const ns = classClusters(result)[0]!;
    expect(classifierLeaves(result.leaves)).toHaveLength(2);

    for (const cls of classifierLeaves(result.leaves)) {
      // Absolute positions — classifier must fit within namespace box
      expect(cls.x).toBeGreaterThanOrEqual(ns.x);
      expect(cls.y).toBeGreaterThanOrEqual(ns.y);
      expect(cls.x + cls.width).toBeLessThanOrEqual(ns.x + ns.width + 1); // 1px tolerance
      expect(cls.y + cls.height).toBeLessThanOrEqual(ns.y + ns.height + 1);
    }
  });
});

// ---------------------------------------------------------------------------
// B1: package/namespace clusters — DotInputGraph.clusters (clusterOk parity)
// ---------------------------------------------------------------------------

describe('layoutClass — DotInputGraph.clusters (B1)', () => {
  it('emits no clusters field when the AST has no namespaces', () => {
    const ast: WrittenAST = makeAST({
      classifiers: [
        { id: 'Solo', display: 'Solo', kind: 'class', typeParams: [], members: [] },
        // second classifier keeps the diagram off the T5 degenerate path
        { id: 'Duo', display: 'Duo', kind: 'class', typeParams: [], members: [] },
      ],
    });
    const captured = classGraphOf(ast, defaultTheme, measurer);
    expect(captured.clusters).toBeUndefined();
  });

  it('emits one DotInputCluster per namespace, with the namespace member ids', () => {
    const ast: WrittenAST = makeAST({
      classifiers: [
        { id: 'Alpha', display: 'Alpha', kind: 'class', typeParams: [], members: [], namespace: 'NS' },
        { id: 'Beta', display: 'Beta', kind: 'class', typeParams: [], members: [], namespace: 'NS' },
        { id: 'Gamma', display: 'Gamma', kind: 'class', typeParams: [], members: [] },
      ],
      namespaces: [{ id: 'NS', display: 'MyNamespace', classifiers: ['Alpha', 'Beta'] }],
    });
    const captured = classGraphOf(ast, defaultTheme, measurer);
    expect(captured.clusters).toHaveLength(1);
    const cluster = captured.clusters![0]!;
    expect(cluster.nodeIds).toEqual(['NS.Alpha', 'NS.Beta']);
    expect(cluster.label).toBe('[MyNamespace]');
  });

  it('assigns each cluster id matching /^cluster[0-9]+$/ (the oracle comparator parseClusters regex — not ns.id verbatim)', () => {
    const ast: WrittenAST = makeAST({
      classifiers: [
        { id: 'Alpha', display: 'Alpha', kind: 'class', typeParams: [], members: [], namespace: 'p1' },
        { id: 'Beta', display: 'Beta', kind: 'class', typeParams: [], members: [], namespace: 'p2' },
      ],
      namespaces: [
        { id: 'p1', display: 'p1', classifiers: ['Alpha'] },
        { id: 'p2', display: 'p2', classifiers: ['Beta'] },
      ],
    });
    const captured = classGraphOf(ast, defaultTheme, measurer);
    expect(captured.clusters).toHaveLength(2);
    for (const cluster of captured.clusters!) {
      expect(cluster.id).toMatch(/^cluster\d+$/);
    }
    // ids must be distinct (one per namespace) — no accidental collision.
    const ids = captured.clusters!.map((c) => c.id);
    expect(new Set(ids).size).toBe(2);
  });

  it('does not add or remove structural nodes when clusters are populated', () => {
    const ast: WrittenAST = makeAST({
      classifiers: [
        { id: 'Alpha', display: 'Alpha', kind: 'class', typeParams: [], members: [], namespace: 'NS' },
        { id: 'Beta', display: 'Beta', kind: 'class', typeParams: [], members: [] },
      ],
      namespaces: [{ id: 'NS', display: 'NS', classifiers: ['Alpha'] }],
    });
    const captured = classGraphOf(ast, defaultTheme, measurer);
    // Same node set as the classifier list — clusters group existing nodes,
    // they never introduce anchor/placeholder nodes for class diagrams.
    expect(captured.nodes.map((n) => n.id).sort()).toEqual(['Beta', 'NS.Alpha']);
  });
});

// ---------------------------------------------------------------------------
// Acceptance criterion 5: extension edge decoration
// ---------------------------------------------------------------------------

describe('layoutClass — Foo <|-- Bar (extension relationship)', () => {
  const ast: WrittenAST = makeAST({
    classifiers: [
      { id: 'Foo', display: 'Foo', kind: 'class', typeParams: [], members: [] },
      { id: 'Bar', display: 'Bar', kind: 'class', typeParams: [], members: [] },
    ],
    relationships: [{ from: 'Bar', to: 'Foo', type: 'extension' }],
  });

  it('the head is EXTENDS', () => {
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(solvedLinks(result)).toHaveLength(1);
    expect(solvedLinks(result)[0]!.input.headDecor).toBe('EXTENDS');
  });

  it('the tail is bare', () => {
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(solvedLinks(result)[0]!.input.tailDecor).toBeUndefined();
  });

  it('dashed is false', () => {
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(solvedLinks(result)[0]!.dashed).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Edge decoration — all relationship types
// ---------------------------------------------------------------------------

describe('layoutClass — edge decoration per relationship type', () => {
  function makeRelAST(type: RelationshipType): WrittenAST {
    return makeAST({
      classifiers: [
        { id: 'A', display: 'A', kind: 'class', typeParams: [], members: [] },
        { id: 'B', display: 'B', kind: 'class', typeParams: [], members: [] },
      ],
      relationships: [{ from: 'A', to: 'B', type }],
    });
  }

  it('implementation: head EXTENDS, dashed=true', () => {
    const result = layoutClass(makeRelAST('implementation'), defaultTheme, measurer);
    expect(solvedLinks(result)[0]!.input.headDecor).toBe('EXTENDS');
    expect(solvedLinks(result)[0]!.dashed).toBe(true);
  });

  it('composition: tail COMPOSITION, dashed=false', () => {
    const result = layoutClass(makeRelAST('composition'), defaultTheme, measurer);
    expect(solvedLinks(result)[0]!.input.tailDecor).toBe('COMPOSITION');
    expect(solvedLinks(result)[0]!.dashed).toBe(false);
  });

  it('aggregation: tail AGGREGATION, dashed=false', () => {
    const result = layoutClass(makeRelAST('aggregation'), defaultTheme, measurer);
    expect(solvedLinks(result)[0]!.input.tailDecor).toBe('AGGREGATION');
    expect(solvedLinks(result)[0]!.dashed).toBe(false);
  });

  it('dependency: head >, dashed=true', () => {
    const result = layoutClass(makeRelAST('dependency'), defaultTheme, measurer);
    expect(solvedLinks(result)[0]!.input.headDecor).toBe('>');
    expect(solvedLinks(result)[0]!.dashed).toBe(true);
  });

  it('association: head >, dashed=false', () => {
    const result = layoutClass(makeRelAST('association'), defaultTheme, measurer);
    expect(solvedLinks(result)[0]!.input.headDecor).toBe('>');
    expect(solvedLinks(result)[0]!.dashed).toBe(false);
  });

  it('usage: both ends bare, dashed=true', () => {
    const result = layoutClass(makeRelAST('usage'), defaultTheme, measurer);
    expect(solvedLinks(result)[0]!.input.headDecor).toBeUndefined();
    expect(solvedLinks(result)[0]!.input.tailDecor).toBeUndefined();
    expect(solvedLinks(result)[0]!.dashed).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// G2 N8: per-relationship `dashed` override + `invis` edge suppression
// ---------------------------------------------------------------------------

describe('layoutClass — a line body independent of the type (G2 N8)', () => {
  it(
    'an explicit `dashed: true` override wins over the type-derived ' + '(association -> dashed=false) default',
    () => {
      const ast = makeAST({
        classifiers: [
          { id: 'A', display: 'A', kind: 'class', typeParams: [], members: [] },
          { id: 'B', display: 'B', kind: 'class', typeParams: [], members: [] },
        ],
        relationships: [{ from: 'A', to: 'B', type: 'association', dashed: true }],
      });
      const result = layoutClass(ast, defaultTheme, measurer);
      expect(solvedLinks(result)[0]!.dashed).toBe(true);
    },
  );

  it('an explicit `dashed: false` override wins over the type-derived ' + '(usage -> dashed=true) default', () => {
    const ast = makeAST({
      classifiers: [
        { id: 'A', display: 'A', kind: 'class', typeParams: [], members: [] },
        { id: 'B', display: 'B', kind: 'class', typeParams: [], members: [] },
      ],
      relationships: [{ from: 'A', to: 'B', type: 'usage', dashed: false }],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(solvedLinks(result)[0]!.dashed).toBe(false);
  });
});

describe('layoutClass — invis relationship suppression (G2 N8)', () => {
  it(
    'an `invis: true` relationship is solved and never drawn (`SvekEdge.java:884-885`: ' +
      'its box still moves the page)',
    () => {
      const ast = makeAST({
        classifiers: [
          { id: 'A', display: 'A', kind: 'class', typeParams: [], members: [] },
          { id: 'B', display: 'B', kind: 'class', typeParams: [], members: [] },
          { id: 'C', display: 'C', kind: 'class', typeParams: [], members: [] },
        ],
        relationships: [
          { from: 'A', to: 'B', type: 'association' },
          { from: 'B', to: 'C', type: 'association', invis: true },
        ],
      });
      const result = layoutClass(ast, defaultTheme, measurer);
      expect(solvedLinks(result).map(({ from, to, hidden }) => [from, to, hidden])).toEqual([
        ['A', 'B', false],
        ['B', 'C', true],
      ]);
    },
  );
});

// ---------------------------------------------------------------------------
// Classifier kind — geo.kind and header italic
// ---------------------------------------------------------------------------

describe('layoutClass — classifier kind field and header italic', () => {
  it('interface classifier has kind="interface" on ClassifierGeo', () => {
    const ast = makeAST({
      classifiers: [{ id: 'IRepo', display: 'Repo', kind: 'interface', typeParams: [], members: [] }],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(classifierLeaves(result.leaves)[0]!.kind).toBe('interface');
  });

  it('abstract classifier has kind="abstract" on ClassifierGeo', () => {
    const ast = makeAST({
      classifiers: [{ id: 'AbstractBase', display: 'Base', kind: 'abstract', typeParams: [], members: [] }],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(classifierLeaves(result.leaves)[0]!.kind).toBe('abstract');
  });

  it('enum classifier has kind="enum" on ClassifierGeo', () => {
    const ast = makeAST({
      classifiers: [{ id: 'Color', display: 'Color', kind: 'enum', typeParams: [], members: [] }],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(classifierLeaves(result.leaves)[0]!.kind).toBe('enum');
  });
});

// ---------------------------------------------------------------------------
// Icon-zone reservation is per-SECTION, not per-ROW (G2 N14)
// ---------------------------------------------------------------------------

describe('layoutClass — member row icon-zone reservation is per-SECTION (G2 N14)', () => {
  // upstream: MethodsOrFieldsArea#hasSmallIcon (cucadiagram/
  // MethodsOrFieldsArea.java:125-138) scans the WHOLE compartment (fields OR
  // methods) for any member with an explicit visibility char -- the icon
  // column (getCircledCharacterRadius()+3 = 14, PlacementStrategyVisibility's
  // fixed `col2`) is then reserved for EVERY row in that section uniformly,
  // not just the rows that individually carry an icon. `getUBlock(null, url)`
  // (a modifier-less row) still occupies the reserved column, just draws
  // nothing in it. Jar-verified against `canuti-20-jotu614` (every row
  // explicit, width = maxRowWidth + 14 + 12 exactly) and `ducoka-05-
  // cuce457`'s "Test Two" (zero rows explicit, width = maxRowWidth + 12, NO
  // icon reserve at all -- the previous code added an unconditional +18
  // regardless of any row's visibilityExplicit, an 18px-too-wide bug).

  it('a section with NO explicit-visibility rows reserves NO icon column (width)', () => {
    const ast = makeAST({
      classifiers: [
        {
          id: 'C',
          display: 'C',
          kind: 'class',
          typeParams: [],
          members: [{ visibility: '+', name: 'symmetric', isStatic: false, isAbstract: false }],
        },
      ],
    });
    const result = layoutClass(asParsed(ast, ['hide circle']), defaultTheme, measurer);
    const fontSpec = { family: defaultTheme.fontFamily, size: defaultTheme.fontSize };
    const textWidth = measurer.measure('symmetric', fontSpec).width;
    // memberAreaWidth = textWidth + 0 (no icon reserve) + 12 (6px margin each side)
    expect(classifierLeaves(result.leaves)[0]!.width).toBeCloseTo(textWidth + 12, 4);
  });

  it('a section with ONE explicit-visibility row reserves the icon column for EVERY row in it (width)', () => {
    const ast = makeAST({
      classifiers: [
        {
          id: 'C',
          display: 'C',
          kind: 'class',
          typeParams: [],
          members: [
            { visibility: '+', name: 'longestone', isStatic: false, isAbstract: false, visibilityExplicit: true },
            { visibility: '+', name: 'plain', isStatic: false, isAbstract: false },
          ],
        },
      ],
    });
    const result = layoutClass(asParsed(ast, ['hide circle']), defaultTheme, measurer);
    const fontSpec = { family: defaultTheme.fontFamily, size: defaultTheme.fontSize };
    const textWidth = measurer.measure('longestone', fontSpec).width;
    // memberAreaWidth = maxRowTextWidth + 14 (icon reserve, once) + 12 (margin)
    expect(classifierLeaves(result.leaves)[0]!.width).toBeCloseTo(textWidth + 14 + 12, 4);
  });
});

// ---------------------------------------------------------------------------
// Edge label passthrough
// ---------------------------------------------------------------------------

describe('layoutClass — edge with label', () => {
  it('the label of the solved link matches the relationship label', () => {
    const ast: WrittenAST = makeAST({
      classifiers: [
        { id: 'X', display: 'X', kind: 'class', typeParams: [], members: [] },
        { id: 'Y', display: 'Y', kind: 'class', typeParams: [], members: [] },
      ],
      relationships: [{ from: 'X', to: 'Y', type: 'association', label: 'uses' }],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(solvedLinks(result)).toHaveLength(1);
    // verify text is set
    expect(solvedLinks(result)[0]!.label).toBe('uses');
  });
});

// ---------------------------------------------------------------------------
// Node minimum width
// ---------------------------------------------------------------------------

describe('layoutClass — minimum node width', () => {
  // G2 N3: `EntityImageClass.calculateDimensionSlow` has NO 100px floor
  // upstream (`PName.MinimumWidth`/`getParamSameClassWidth()` both default
  // 0) -- the pre-fix flat `Math.max(100, ...)` clamp was a made-up
  // divergence, not a ported behavior; width is now the badge+name box
  // formula (`class-badge.ts`'s doc comment), which for a single letter
  // with a badge is well under 100px.
  it('a single-character class is NOT floored to 100px (matches upstream: no MinimumWidth default)', () => {
    const ast = makeAST({
      classifiers: [{ id: 'A', display: 'A', kind: 'class', typeParams: [], members: [] }],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(classifierLeaves(result.leaves)[0]!.width).toBeLessThan(100);
    expect(classifierLeaves(result.leaves)[0]!.width).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// Layout direction — parent ranks above child for extension/implementation
// ---------------------------------------------------------------------------

describe('layoutClass — hierarchical layout direction', () => {
  // The rank follows which endpoint upstream's Link put FIRST, not the
  // relationship type: the jar emits `entity1 -> entity2` verbatim and never
  // reorders it. `parentIsLinkEntity1` carries that, because this port
  // normalizes every inheritance form to from=child / to=parent and would
  // otherwise have lost it. Ranking on the type alone put the interface of a
  // `D ..|> I` on the TOP rank, where the jar ranks it below.
  const twoClasses = [
    { id: 'Animal', display: 'Animal', kind: 'class' as const, typeParams: [], members: [] },
    { id: 'Dog', display: 'Dog', kind: 'class' as const, typeParams: [], members: [] },
  ];

  it('parent-first source (`Animal <|-- Dog`, `class Dog extends Animal`) ranks the parent above', () => {
    const ast: WrittenAST = makeAST({
      classifiers: twoClasses,
      relationships: [{ from: 'Dog', to: 'Animal', type: 'extension', reversed: true }],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    const animal = classifierLeaves(result.leaves).find((c) => c.id === 'Animal')!;
    const dog = classifierLeaves(result.leaves).find((c) => c.id === 'Dog')!;
    expect(animal.y).toBeLessThan(dog.y);
  });

  it('child-first source (`Dog --|> Animal`) ranks the CHILD above, as the jar does', () => {
    const ast: WrittenAST = makeAST({
      classifiers: twoClasses,
      relationships: [{ from: 'Dog', to: 'Animal', type: 'extension', reversed: false }],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    const animal = classifierLeaves(result.leaves).find((c) => c.id === 'Animal')!;
    const dog = classifierLeaves(result.leaves).find((c) => c.id === 'Dog')!;
    expect(dog.y).toBeLessThan(animal.y);
  });

  it('a child-first realization (`Dog ..|> Pet`) ranks the interface BELOW', () => {
    const ast: WrittenAST = makeAST({
      classifiers: [
        { id: 'Dog', display: 'Dog', kind: 'class', typeParams: [], members: [] },
        { id: 'Pet', display: 'Pet', kind: 'interface', typeParams: [], members: [] },
      ],
      relationships: [{ from: 'Dog', to: 'Pet', type: 'implementation', reversed: false }],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    const dog = classifierLeaves(result.leaves).find((c) => c.id === 'Dog')!;
    const pet = classifierLeaves(result.leaves).find((c) => c.id === 'Pet')!;
    expect(dog.y).toBeLessThan(pet.y);
  });

  // B6/M7: the dot edge runs in upstream's own Link order for EVERY
  // relationship type, not just the two hierarchical ones. Upstream inverts a
  // link only on an explicit `-left-`/`-up-` direction word
  // (`CommandLinkClass.java:362-363`, whose `getDirection` at `:517-527`
  // strips `<`/`>`/`|`/`*` before classifying), so `A <-- B` is emitted
  // `A -> B` and ranks A above B. This port normalizes `from`/`to` by the
  // arrowhead instead; the core link keeps upstream's order.
  it('a left-headed association (`Animal <-- Dog`) ranks the ARROWHEAD end above', () => {
    const ast: WrittenAST = makeAST({
      classifiers: twoClasses,
      // `<--` normalizes to from=Dog/to=Animal here, but upstream's Link is
      // (cl1=Animal, cl2=Dog) — unreversed, because `<--` reduces to `--`.
      relationships: [
        {
          from: 'Dog',
          to: 'Animal',
          type: 'association',
          reversed: true,
        },
      ],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    const animal = classifierLeaves(result.leaves).find((c) => c.id === 'Animal')!;
    const dog = classifierLeaves(result.leaves).find((c) => c.id === 'Dog')!;
    expect(animal.y).toBeLessThan(dog.y);
  });

  // T1/B33: the orientation must survive endpoint RESOLUTION. `from`/`to` are
  // rewritten by `class-command-relationships.ts`'s
  // `resolveRelationshipEndpoint` after the parser saw the raw ids, so inside a `namespace` (or with an `as "alias"`
  // declaration) the two no longer agree. B6 decided orientation by comparing
  // them, which silently returned "not reversed" for 28 of the 32 fixtures in
  // `direction-backlog.json` — `class/famizo-04-joxe063` emitted `d1 -> c1`
  // where the jar emits `c1 -> d1`.
  it('a left-headed association still inverts when endpoints were namespace-resolved', () => {
    const nsClasses = [
      { id: 'net.sourceforge.Animal', display: 'Animal', kind: 'class' as const, typeParams: [], members: [] },
      { id: 'net.sourceforge.Dog', display: 'Dog', kind: 'class' as const, typeParams: [], members: [] },
    ];
    const ast: WrittenAST = makeAST({
      classifiers: nsClasses,
      relationships: [
        {
          from: 'net.sourceforge.Dog',
          to: 'net.sourceforge.Animal',
          type: 'association',
          reversed: true,
        },
      ],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    const animal = classifierLeaves(result.leaves).find((c) => c.id === 'net.sourceforge.Animal')!;
    const dog = classifierLeaves(result.leaves).find((c) => c.id === 'net.sourceforge.Dog')!;
    expect(animal.y).toBeLessThan(dog.y);
  });

  it('a right-headed association (`Animal --> Dog`) keeps source order', () => {
    const ast: WrittenAST = makeAST({
      classifiers: twoClasses,
      relationships: [
        {
          from: 'Animal',
          to: 'Dog',
          type: 'association',
        },
      ],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    const animal = classifierLeaves(result.leaves).find((c) => c.id === 'Animal')!;
    const dog = classifierLeaves(result.leaves).find((c) => c.id === 'Dog')!;
    expect(animal.y).toBeLessThan(dog.y);
  });
});

// ---------------------------------------------------------------------------
// Hide/show directives — layout effects
// ---------------------------------------------------------------------------

describe('layoutClass — hide/show directives', () => {
  it('hide members: classifier box height is smaller than with visible members', () => {
    const memberSpec = {
      visibility: '+' as const,
      name: 'x',
      type: 'int',
      isStatic: false,
      isAbstract: false,
    };
    const astWithMembers = makeAST({
      classifiers: [{ id: 'Foo', display: 'Foo', kind: 'class', typeParams: [], members: [memberSpec] }],
    });
    const astHideMembers = makeAST({
      classifiers: [{ id: 'Foo', display: 'Foo', kind: 'class', typeParams: [], members: [{ ...memberSpec }] }],
    });
    const heightWith = classifierLeaves(layoutClass(astWithMembers, defaultTheme, measurer).leaves)[0]!.height;
    const heightHidden = classifierLeaves(
      layoutClass(asParsed(astHideMembers, ['hide members']), defaultTheme, measurer).leaves,
    )[0]!.height;
    expect(heightHidden).toBeLessThan(heightWith);
  });

  it(
    'G2 N58 item 40: `skinparam style strictuml` suppresses the circled-character badge ' +
      "-- CucaDiagram#showPortion's unconditional CIRCLED_CHARACTER guard, jar-" +
      "verified against fogexa-30-zupo141 ('dummy' class: badge-off width " +
      '51.85 exactly matches headerTextWidth+NAME_MARGIN_TOTAL(6), no badge ' +
      'reservation)',
    () => {
      // Core reads the diagram's own skin param (`CucaDiagram#showPortion`), so the document says it.
      const plainResult = layoutClass(parseClassLines('class dummy'), defaultTheme, measurer);
      const strictResult = layoutClass(
        parseClassLines('skinparam style strictuml', 'class dummy'),
        defaultTheme,
        measurer,
      );
      const fontSpec = { family: defaultTheme.fontFamily, size: defaultTheme.fontSize };
      const headerTextWidth = measurer.measure('dummy', fontSpec).width;
      const NAME_MARGIN_TOTAL = 6;
      // No badge reservation at all -- narrower than the badge-shown box, and
      // exactly the bare name-text width (no BADGE_BOX_WIDTH term).
      // ADR-1: layout no longer pre-rounds (emission formats numeric
      // attributes to 3 decimals, T5) -- `toBeCloseTo` guards only against
      // unrelated floating-point drift, not a rounding step.
      expect(classifierLeaves(strictResult.leaves)[0]!.width).toBeCloseTo(headerTextWidth + NAME_MARGIN_TOTAL, 3);
      expect(classifierLeaves(strictResult.leaves)[0]!.width).toBeLessThan(
        classifierLeaves(plainResult.leaves)[0]!.width,
      );
    },
  );
});

// ---------------------------------------------------------------------------
// Notes-on-entity: laid out as a node + connector
// ---------------------------------------------------------------------------

describe('layoutClass — note on entity', () => {
  it('produces a NoteGeo with text lines, resolved via the general opalisable mechanism (G2/N14)', () => {
    const ast: WrittenAST = makeAST({
      classifiers: [{ id: 'A', display: 'A', kind: 'class', typeParams: [], members: [] }],
      notes: [{ id: '__note_0', target: 'A', position: 'right', text: 'hi\nthere' }],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(noteLeaves(result.leaves)).toHaveLength(1);
    const note = noteLeaves(result.leaves)[0]!;
    expect(note.id).toBe('__note_0');
    // Two 13pt lines inside the note's margins (`EntityImageNote.java:139-150`).
    expect(note.coreLeaf.image).toBeInstanceOf(EntityImageNote);
    expect({ width: note.width, height: note.height }).toEqual({ width: note.coreLeaf.width, height: 36 });
    // G2/N14: a single connection to a non-note entity resolves via the
    // general opalisable mechanism (EntityImageNote.java's opaleLine
    // branch) -- the line is folded into the note's outline (see
    // plans/g2-class-svg/ledger.md N13/N14).
    expect(solvedLinks(result).map((link) => link.opale)).toEqual([true]);
  });
});
// ---------------------------------------------------------------------------
// G2/N16 Kind B: freestanding note + a regular relationship line
// ---------------------------------------------------------------------------

describe('layoutClass — freestanding note + relationship (G2/N16 Kind B)', () => {
  it('resolves via the opalisable mechanism and suppresses the connecting edge (isOpalisable, exactly one connection)', () => {
    const ast: WrittenAST = makeAST({
      classifiers: [{ id: 'Bar', display: 'Bar', kind: 'class', typeParams: [], members: [] }],
      notes: [{ id: 'N1', text: 'A note' }],
      relationships: [{ from: 'N1', to: 'Bar', type: 'dependency' }],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(noteLeaves(result.leaves)).toHaveLength(1);
    const note = noteLeaves(result.leaves)[0]!;
    expect(note.id).toBe('N1');
    // The relationship draws NO separate `<g class="link">` -- merged into
    // the note's own outline (`SvekEdge#drawU`'s `if (opale) return;`) --
    // but stays one of the pass's solved lines.
    expect(solvedLinks(result)).toHaveLength(1);
    expect(solvedLinks(result)[0]!.opale).toBe(true);
  });

  it('keeps the ordinary edge draw when the note has TWO connections (isOpalisable requires exactly one)', () => {
    const ast: WrittenAST = makeAST({
      classifiers: [
        { id: 'Bar', display: 'Bar', kind: 'class', typeParams: [], members: [] },
        { id: 'Baz', display: 'Baz', kind: 'class', typeParams: [], members: [] },
      ],
      notes: [{ id: 'N1', text: 'A note' }],
      relationships: [
        { from: 'N1', to: 'Bar', type: 'dependency' },
        { from: 'N1', to: 'Baz', type: 'dependency' },
      ],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    // Both relationships still draw as ordinary edges.
    expect(solvedLinks(result).map((link) => link.opale)).toEqual([false, false]);
  });

  it('keeps the ordinary edge draw when a freestanding note has NO connection at all', () => {
    const ast: WrittenAST = makeAST({
      classifiers: [{ id: 'Bar', display: 'Bar', kind: 'class', typeParams: [], members: [] }],
      notes: [{ id: 'N1', text: 'A note' }],
    });
    const result = layoutClass(ast, defaultTheme, measurer);
    expect(noteLeaves(result.leaves)).toHaveLength(1);
    expect(solvedLinks(result)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// A2s F-A / A5 — global `hide fields`/`hide methods` suppress the WHOLE
// compartment (divider + margins), not just the rows: upstream getBody returns
// the fields-only / methods-only / empty block with NO MethodsOrFieldsArea for
// the hidden portion (cucadiagram/BodierLikeClassOrObject.java:240-244).
// ---------------------------------------------------------------------------

describe('layoutClass — global hide fields/methods compartment suppression (A5)', () => {
  const field = { visibility: '+' as const, name: 'a', type: 'int', isStatic: false, isAbstract: false };
  const method = {
    visibility: '+' as const,
    name: 'm',
    params: [] as string[],
    isStatic: false,
    isAbstract: false,
  };

  it('`hide methods` suppresses the compartment exactly like the jar-verified entity-scoped flag (vegubu-29 shape)', () => {
    const withGlobal = makeAST({
      classifiers: [{ id: 'C', display: 'C', kind: 'class', typeParams: [], members: [field, { ...method }] }],
    });
    // Entity-scoped suppression (G2 N26, jar-verified nirija-04-veti140)
    // already drops the whole compartment -- the global form must match it,
    // and both must be SHORTER than hiding the method row only (a private
    // method under `hide private methods` keeps its compartment).
    const withFlag = makeAST({
      classifiers: [{ id: 'C', display: 'C', kind: 'class', typeParams: [], members: [field, method] }],
    });
    const privateMethod = { ...method, visibility: '-' as const, visibilityExplicit: true };
    const rowsOnly = makeAST({
      classifiers: [{ id: 'C', display: 'C', kind: 'class', typeParams: [], members: [field, privateMethod] }],
    });
    const a = classifierLeaves(layoutClass(asParsed(withGlobal, ['hide methods']), defaultTheme, measurer).leaves)[0]!;
    const b = classifierLeaves(layoutClass(asParsed(withFlag, ['hide C methods']), defaultTheme, measurer).leaves)[0]!;
    const c = classifierLeaves(
      layoutClass(asParsed(rowsOnly, ['hide private methods']), defaultTheme, measurer).leaves,
    )[0]!;
    expect(a.height).toBe(b.height);
    expect(a.height).toBeLessThan(c.height);
  });

  it('`hide fields` + `hide methods` collapses to the header-only box (gabejo-44 shape)', () => {
    const bothHidden = makeAST({
      classifiers: [
        {
          id: 'C',
          display: 'C',
          kind: 'class',
          typeParams: [],
          members: [{ ...field }, { ...method }],
        },
      ],
    });
    const bare = makeAST({
      classifiers: [{ id: 'C', display: 'C', kind: 'class', typeParams: [], members: [] }],
    });
    const a = classifierLeaves(
      layoutClass(asParsed(bothHidden, ['hide fields', 'hide methods']), defaultTheme, measurer).leaves,
    )[0]!;
    const b = classifierLeaves(layoutClass(asParsed(bare, ['hide members']), defaultTheme, measurer).leaves)[0]!;
    expect(a.height).toBe(b.height);
  });

  it('`show methods` (last writer) restores the compartment', () => {
    const ast = makeAST({
      classifiers: [{ id: 'C', display: 'C', kind: 'class', typeParams: [], members: [field, method] }],
    });
    const plain = makeAST({
      classifiers: [{ id: 'C', display: 'C', kind: 'class', typeParams: [], members: [field, method] }],
    });
    const a = classifierLeaves(
      layoutClass(asParsed(ast, ['hide methods', 'show methods']), defaultTheme, measurer).leaves,
    )[0]!;
    const b = classifierLeaves(layoutClass(plain, defaultTheme, measurer).leaves)[0]!;
    expect(a.height).toBe(b.height);
  });
});
