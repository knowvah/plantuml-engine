/**
 * The elk-engine backend (eeb D1): the shared contract, plus the seam behaviour
 * every backend owes the proxy layer — ownership, the unported
 * `ElkEdge#isHierarchical`, null and empty-set property values, one wrapper per
 * ELK object, and the proxy `EnumSet` equivalence (D2).
 */
import * as ElkEngine from '@knowvah/elk-engine';
import { describe, expect, it, vi } from 'vitest';

import { ElkBackendError, type ElkBackend } from '../../../src/core/elk/elk-backend.js';
import { elkEnum, ELK_CORE_OPTIONS_PACKAGE } from '../../../src/core/elk/elk-object.js';
import { createElkEngineBackend } from '../../../src/core/elk/elk-engine-backend.js';
import { loadElk } from '../../../src/core/elk/load-elk.js';
import { NullElkProgressMonitor } from '../../../src/core/elk/elk-engine-null-monitor.js';
import { CoreOptions } from '../../../src/core/elk/proxy/core/options/CoreOptions.js';
import { Direction } from '../../../src/core/elk/proxy/core/options/Direction.js';
import { EdgeLabelPlacement } from '../../../src/core/elk/proxy/core/options/EdgeLabelPlacement.js';
import { HierarchyHandling } from '../../../src/core/elk/proxy/core/options/HierarchyHandling.js';
import { NodeLabelPlacement } from '../../../src/core/elk/proxy/core/options/NodeLabelPlacement.js';
import { SizeConstraint } from '../../../src/core/elk/proxy/core/options/SizeConstraint.js';
import { ElkPadding } from '../../../src/core/elk/proxy/core/math/ElkPadding.js';
import type { ElkNode } from '../../../src/core/elk/proxy/graph/ElkNode.js';
import { runElkBackendContract } from './elk-backend.contract.js';

runElkBackendContract('elk-engine', () => createElkEngineBackend(ElkEngine));
runElkBackendContract('loadElk()', loadElk);

const NOT_OURS = 'ElkNode was not created by this ElkBackend';

function backend(): ElkBackend {
  return createElkEngineBackend(ElkEngine);
}

/** Two nodes and one edge under `root`; returns the two nodes after layout. */
function laidOutPair(elk: ElkBackend, root: ElkNode): [ElkNode, ElkNode] {
  const a = elk.createNode(root);
  a.setDimensions(100, 50);
  const b = elk.createNode(root);
  b.setDimensions(80, 40);
  elk.createSimpleEdge(a, b);
  elk.layout(root);
  return [a, b];
}

function coordinates(nodes: readonly ElkNode[]): number[][] {
  return nodes.map((n) => [n.getX(), n.getY(), n.getWidth(), n.getHeight()]);
}

describe('elk-engine backend: graph ownership', () => {
  it('rejects a node or edge created by another backend', () => {
    const [first, second] = [backend(), backend()];
    const foreign = first.createGraph();
    const foreignEdge = first.createSimpleEdge(first.createNode(foreign), first.createNode(foreign));
    expect(() => second.createNode(foreign)).toThrow(ElkBackendError);
    expect(() => second.layout(foreign)).toThrow(NOT_OURS);
    expect(() => second.createLabel(foreign)).toThrow(NOT_OURS);
    expect(() => second.createLabel(foreignEdge)).toThrow(NOT_OURS);
    expect(() => second.createSimpleEdge(second.createGraph(), foreign)).toThrow(NOT_OURS);
  });

  it('rejects a node from the backend loadElk() returns', async () => {
    const foreign = (await loadElk()).createGraph();
    expect(() => backend().createNode(foreign)).toThrow(NOT_OURS);
  });

  it('hands out one wrapper per ELK object', () => {
    const elk = backend();
    const root = elk.createGraph();
    const child = elk.createNode(root);
    const label = elk.createLabel(child);
    const edge = elk.createSimpleEdge(child, elk.createNode(root));
    expect(child.getParent()).toBe(root);
    expect(child.getParent()).toBe(child.getParent());
    expect(child.getLabels()[0]).toBe(label);
    expect(edge.getContainingNode()).toBe(root);
    expect(root.getParent()).toBeNull();
  });

  it('hands out one wrapper per edge section and bend point', () => {
    const elk = backend();
    const root = elk.createGraph();
    const [a, b, c] = [elk.createNode(root), elk.createNode(root), elk.createNode(root)];
    for (const node of [a, b, c]) node.setDimensions(40, 20);
    elk.createSimpleEdge(a, b);
    elk.createSimpleEdge(b, c);
    // a → c skips b's layer, so ELK routes it with bend points.
    const skip = elk.createSimpleEdge(a, c);
    elk.layout(root);
    const sections = skip.getSections();
    expect(sections).toHaveLength(1);
    const section = sections[0]!; // length asserted above
    expect(skip.getSections()[0]).toBe(section);
    expect(section.getBendPoints().length).toBeGreaterThan(0);
    expect(section.getBendPoints()[0]).toBe(section.getBendPoints()[0]);
  });

  it('keeps labels in creation order and copies each collection', () => {
    const elk = backend();
    const root = elk.createGraph();
    const edge = elk.createSimpleEdge(elk.createNode(root), elk.createNode(root));
    for (const text of ['X', '1', '2']) elk.createLabel(edge).setText(text);
    const labels = edge.getLabels();
    expect(labels.map((l) => l.getText())).toEqual(['X', '1', '2']);
    expect(edge.getLabels()).not.toBe(labels);
    expect(edge.getLabels()).toEqual(labels);
  });

  it('throws NullPointerException for an edge whose nodes share no graph, as the proxy does', () => {
    const elk = backend();
    const edge = elk.createSimpleEdge(elk.createNode(elk.createGraph()), elk.createNode(elk.createGraph()));
    expect(() => edge.getContainingNode()).toThrow('NullPointerException');
  });

  it('throws on ElkEdge.isHierarchical, as the proxy does (ElkEdge.java:36-38)', () => {
    const elk = backend();
    const root = elk.createGraph();
    const edge = elk.createSimpleEdge(elk.createNode(root), elk.createNode(root));
    expect(() => edge.isHierarchical()).toThrow('UnsupportedOperationException');
  });
});

/** root ─ a ─ a1 ─ a11, root ─ b ─ b1, built through the backend. */
function tree(elk: ElkBackend): Record<'root' | 'a' | 'a1' | 'a11' | 'b' | 'b1', ElkNode> {
  const root = elk.createGraph();
  const a = elk.createNode(root);
  const a1 = elk.createNode(a);
  const a11 = elk.createNode(a1);
  const b = elk.createNode(root);
  const b1 = elk.createNode(b);
  return { root, a, a1, a11, b, b1 };
}

describe('elk-engine backend: edge containment (ELK ElkGraphUtil#updateContainment)', () => {
  const elk = backend();
  const t = tree(elk);

  it.each([
    ['siblings', t.a, t.b, t.root],
    ['a self-loop', t.a1, t.a1, t.a],
    ['source is the target’s parent', t.a, t.a1, t.a],
    ['target is the source’s parent', t.a1, t.a, t.a],
    ['target is a deeper descendant of the source', t.a, t.a11, t.a],
    ['source is a deeper descendant of the target', t.a11, t.a, t.a],
    ['unrelated nodes at different depths', t.a11, t.b1, t.root],
    ['unrelated nodes at equal depth', t.a1, t.b1, t.root],
  ])('contains an edge between %s in the right node', (_case, source, target, expected) => {
    expect(elk.createSimpleEdge(source, target).getContainingNode()).toBe(expected);
  });
});

describe('elk-engine backend: property values', () => {
  it('removes a property set to an empty EnumSet, the null ELK receives', () => {
    const elk = backend();
    const unset = elk.createGraph();
    const expected = coordinates(laidOutPair(elk, unset));
    const cleared = elk.createGraph();
    cleared.setProperty(CoreOptions.DIRECTION, Direction.DOWN);
    cleared.setProperty(CoreOptions.DIRECTION, new Set());
    expect(coordinates(laidOutPair(elk, cleared))).toEqual(expected);
    // DOWN itself stacks the pair; the default (layered: RIGHT) puts it side by side.
    const down = elk.createGraph();
    down.setProperty(CoreOptions.DIRECTION, Direction.DOWN);
    expect(coordinates(laidOutPair(elk, down))).not.toEqual(expected);
  });

  it('maps an ElkPadding proxy in upstream order (top, right, bottom, left)', () => {
    const elk = backend();
    const root = elk.createGraph();
    root.setProperty(CoreOptions.DIRECTION, Direction.DOWN);
    root.setProperty(CoreOptions.PADDING, new ElkPadding(1, 2, 3, 4));
    const [a, b] = laidOutPair(elk, root);
    expect([a.getX(), a.getY()]).toEqual([4, 1]);
    expect([root.getWidth(), root.getHeight()]).toEqual([106, 114]);
    expect(b.getY()).toBe(71);
  });

  it('maps a single proxy enum through its true ELK constant', () => {
    const elk = backend();
    const root = elk.createGraph();
    root.setProperty(CoreOptions.DIRECTION, Direction.DOWN);
    root.setProperty(CoreOptions.HIERARCHY_HANDLING, HierarchyHandling.INCLUDE_CHILDREN);
    const a = elk.createNode(root);
    a.setDimensions(100, 50);
    const b = elk.createNode(root);
    b.setDimensions(80, 40);
    const edge = elk.createSimpleEdge(a, b);
    const tail = elk.createLabel(edge);
    tail.setText('1');
    tail.setDimensions(8, 13);
    tail.setProperty(CoreOptions.EDGE_LABELS_PLACEMENT, EdgeLabelPlacement.TAIL);
    edge.setProperty(CoreOptions.EDGE_LABELS_INLINE, true);
    elk.layout(root);
    expect([tail.getX(), tail.getY()]).toEqual([65, 64]);
  });

  it('refuses an enum class elk-engine does not export', () => {
    const root = backend().createGraph();
    expect(() =>
      root.setProperty(CoreOptions.DIRECTION, elkEnum(`${ELK_CORE_OPTIONS_PACKAGE}.NoSuchEnum`, 'X')),
    ).toThrow('org.eclipse.elk.core.options.NoSuchEnum is not an elk-engine enum');
  });

  it('refuses an elk-engine export that is not an enum class', () => {
    const root = backend().createGraph();
    expect(() => root.setProperty(CoreOptions.DIRECTION, elkEnum('org.eclipse.elk.core.math.ElkPadding', 'X'))).toThrow(
      'org.eclipse.elk.core.math.ElkPadding is not an elk-engine enum',
    );
  });

  it('refuses a CoreOptions field that is not an option', () => {
    const root = backend().createGraph();
    // A private static default value of elk-engine's CoreOptions: an object, but no IProperty.
    const notOption = { field: 'DIRECTION_DEFAULT', id: 'org.eclipse.elk.direction', type: 'ENUM' } as const;
    expect(() => root.setProperty(notOption, true)).toThrow(
      'CoreOptions.DIRECTION_DEFAULT is not an elk-engine option',
    );
  });

  it('refuses a CoreOptions field elk-engine does not export', () => {
    const root = backend().createGraph();
    const unknown = { field: 'NO_SUCH_OPTION', id: 'org.eclipse.elk.noSuchOption', type: 'BOOLEAN' } as const;
    expect(() => root.setProperty(unknown, true)).toThrow('CoreOptions.NO_SUCH_OPTION is not an elk-engine option');
  });

  it('refuses a proxy EnumSet on an option with no effective-value analysis', () => {
    const root = backend().createGraph();
    expect(() => root.setProperty(CoreOptions.NODE_SIZE_CONSTRAINTS, new Set([SizeConstraint.NODE_LABELS]))).toThrow(
      'org.eclipse.elk.nodeSize.constraints: no effective value is known for an EnumSet of proxy enums ' +
        '(net.sourceforge.plantuml.elk.proxy.core.options.SizeConstraint [NODE_LABELS]); upstream never sets it',
    );
  });

  it('sets the [OUTSIDE] equivalent for a proxy NODE_LABELS_PLACEMENT set (D2), as on a node as on a label', () => {
    const elk = backend();
    const root = elk.createGraph();
    root.setProperty(CoreOptions.DIRECTION, Direction.DOWN);
    const node = elk.createNode(root);
    node.setDimensions(100, 50);
    node.setProperty(CoreOptions.NODE_LABELS_PLACEMENT, new Set([NodeLabelPlacement.INSIDE]));
    const label = elk.createLabel(node);
    label.setDimensions(100, 40);
    elk.layout(root);
    expect([label.getX(), label.getY()]).toEqual([0, 0]);
  });

  it('carries the ELK option id of every CoreOptions field upstream reflects', () => {
    for (const property of Object.values(CoreOptions)) {
      const field = property.field as keyof typeof ElkEngine.CoreOptions;
      const engineProperty = ElkEngine.CoreOptions[field] as { getId(): string };
      expect(engineProperty.getId()).toBe(property.id);
    }
  });
});

describe('elk-engine backend: layout', () => {
  it('wraps an exception thrown inside ELK with its cause', () => {
    const elk = backend();
    const root = elk.createGraph();
    // A boolean where ELK expects a Direction: stored as Java generics would, then ELK fails reading it.
    root.setProperty(CoreOptions.DIRECTION, true);
    elk.createNode(root).setDimensions(10, 10);
    let caught: unknown;
    try {
      elk.layout(root);
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ElkBackendError);
    expect((caught as ElkBackendError).message).toBe('elk-engine layout failed');
    expect((caught as ElkBackendError).cause).toBeInstanceOf(Error);
  });

  it('registers the layered algorithm once, however many backends lay out', () => {
    const service = ElkEngine.LayoutMetaDataService.getInstance();
    const first = backend();
    laidOutPair(first, first.createGraph());
    const register = vi.spyOn(service, 'registerLayoutMetaDataProviders');
    try {
      for (const elk of [backend(), backend()]) laidOutPair(elk, elk.createGraph());
      expect(register).not.toHaveBeenCalled();
    } finally {
      register.mockRestore();
    }
    expect(service.getAlgorithmData('org.eclipse.elk.layered')).not.toBeNull();
  });
});

describe('NullElkProgressMonitor (ELK core/util/NullElkProgressMonitor.java)', () => {
  it('does nothing and answers as the Java does', () => {
    const monitor = new NullElkProgressMonitor();
    expect(monitor.isCanceled()).toBe(false);
    expect(monitor.begin('task', 1)).toBe(false);
    monitor.worked(1);
    monitor.done();
    monitor.log('x');
    monitor.logGraph(null, 'tag');
    expect(monitor.isRunning()).toBe(false);
    expect(monitor.getTaskName()).toBeNull();
    expect(monitor.subTask(1)).toBe(monitor);
    expect(monitor.getSubMonitors()).toBeNull();
    expect(monitor.getParentMonitor()).toBeNull();
    expect(monitor.isLoggingEnabled()).toBe(false);
    expect(monitor.isLogPersistenceEnabled()).toBe(false);
    expect(monitor.getLogs()).toBeNull();
    expect(monitor.getLoggedGraphs()).toBeNull();
    expect(monitor.getDebugFolder()).toBeNull();
    expect(monitor.isExecutionTimeMeasured()).toBe(false);
    expect(monitor.getExecutionTime()).toBe(0);
  });
});
