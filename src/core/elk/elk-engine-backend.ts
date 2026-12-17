/**
 * `ElkBackend` over `@knowvah/elk-engine`'s synchronous ELK object model (eeb
 * D1): upstream's `elk/proxy/` layer, where every proxy holds the true ELK
 * object and forwards to it. The graph is built through elk-engine's
 * `ElkGraphUtil` and laid out by its `RecursiveGraphLayoutEngine`, as the jar
 * does through reflection. Type-only imports of the package (D3): every value
 * comes from the module the backend is built over.
 *
 * Identity (D1): Java's proxy `equals` delegates to the wrapped object, and
 * `getParent()` builds a new wrapper each call. Here proxies compare by
 * identity, so each backend hands out exactly one wrapper per true object.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/elk/proxy/graph/util/ElkGraphUtil.java:8-30
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/elk/proxy/core/RecursiveGraphLayoutEngine.java:7-13
 */
import type * as ElkEngine from '@knowvah/elk-engine';
import type {
  ElkBendPoint as TrueBendPoint,
  ElkEdge as TrueEdge,
  ElkEdgeSection as TrueEdgeSection,
  ElkGraphElement as TrueGraphElement,
  ElkLabel as TrueLabel,
  ElkNode as TrueNode,
} from '@knowvah/elk-engine';

import { ElkBackendError, type ElkBackend } from './elk-backend.js';
import { NullElkProgressMonitor } from './elk-engine-null-monitor.js';
import { engineProperty, engineValue } from './elk-engine-options.js';
import type { IProperty } from './elk-object.js';
import type { ElkBendPoint } from './proxy/graph/ElkBendPoint.js';
import type { ElkEdge } from './proxy/graph/ElkEdge.js';
import type { ElkEdgeSection } from './proxy/graph/ElkEdgeSection.js';
import type { ElkLabel } from './proxy/graph/ElkLabel.js';
import type { ElkNode } from './proxy/graph/ElkNode.js';
import { trueValueOf, type ElkPropertyArgument, type ElkWithProperty } from './proxy/graph/ElkWithProperty.js';

/** The `@knowvah/elk-engine` module namespace a backend is built over. */
export type ElkEngineModule = typeof ElkEngine;

const NOT_OURS = 'ElkNode was not created by this ElkBackend';

/** Thrown where upstream's Java throws; named after the Java exception. */
const UNSUPPORTED_OPERATION = 'UnsupportedOperationException';

/**
 * The layout-metadata services on which `LayeredMetaDataProvider` is
 * registered (D8). Concurrency contract: `LayoutMetaDataService` is a process
 * singleton, `layout` never yields, so a check-then-add cannot interleave. If
 * another caller in the process uses elk-engine's `layout()`, it registers
 * every provider on the same service; layered stays ELK's default algorithm,
 * and upstream never sets `CoreOptions.ALGORITHM`.
 */
const REGISTERED = new WeakSet<object>();

/**
 * The jar's `META-INF/services/org.eclipse.elk.core.data.ILayoutMetaDataProvider`
 * lists `LayeredMetaDataProvider` alone.
 */
function ensureLayeredRegistered(module: ElkEngineModule): void {
  const service = module.LayoutMetaDataService.getInstance();
  if (REGISTERED.has(service)) return;
  service.registerLayoutMetaDataProviders(new module.LayeredMetaDataProvider());
  REGISTERED.add(service);
}

/**
 * `ElkWithProperty`: the true object plus `setProperty`.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/elk/proxy/graph/ElkWithProperty.java:10-48
 */
abstract class EngineElement<T extends TrueGraphElement> implements ElkWithProperty {
  constructor(
    readonly owner: ElkEngineBackend,
    readonly obj: T,
  ) {}

  setProperty(key: IProperty, value: ElkPropertyArgument): void {
    const module = this.owner.module;
    this.obj.setProperty(engineProperty(module, key), engineValue(module, key, trueValueOf(value)));
  }

  getLabels(): readonly ElkLabel[] {
    return [...this.obj.getLabels()].map((label) => this.owner.label(label));
  }
}

/** @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/elk/proxy/graph/ElkLabel.java:5-31 */
class EngineLabel extends EngineElement<TrueLabel> implements ElkLabel {
  setText(text: string): void {
    this.obj.setText(text);
  }
  setDimensions(width: number, height: number): void {
    this.obj.setDimensions(width, height);
  }
  getText(): string {
    return this.obj.getText() as string;
  }
  getX(): number {
    return this.obj.getX();
  }
  getY(): number {
    return this.obj.getY();
  }
}

/** @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/elk/proxy/graph/ElkNode.java:8-51 */
class EngineNode extends EngineElement<TrueNode> implements ElkNode {
  /** `null` for a graph root (`ElkNode.java:14-20`). */
  getParent(): ElkNode | null {
    const parent = this.obj.getParent();
    return parent === null ? null : this.owner.node(parent);
  }
  getX(): number {
    return this.obj.getX();
  }
  getY(): number {
    return this.obj.getY();
  }
  getWidth(): number {
    return this.obj.getWidth();
  }
  getHeight(): number {
    return this.obj.getHeight();
  }
  setDimensions(width: number, height: number): void {
    this.obj.setDimensions(width, height);
  }
}

/** @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/elk/proxy/graph/ElkBendPoint.java:7-33 */
class EngineBendPoint implements ElkBendPoint {
  constructor(readonly obj: TrueBendPoint) {}

  getX(): number {
    return this.obj.getX();
  }
  getY(): number {
    return this.obj.getY();
  }
}

/** @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/elk/proxy/graph/ElkEdgeSection.java:10-53 */
class EngineEdgeSection implements ElkEdgeSection {
  constructor(
    readonly owner: ElkEngineBackend,
    readonly obj: TrueEdgeSection,
  ) {}

  getStartX(): number {
    return this.obj.getStartX();
  }
  getStartY(): number {
    return this.obj.getStartY();
  }
  getEndX(): number {
    return this.obj.getEndX();
  }
  getEndY(): number {
    return this.obj.getEndY();
  }
  getBendPoints(): readonly ElkBendPoint[] {
    return [...this.obj.getBendPoints()].map((point) => this.owner.bendPoint(point));
  }
}

/** @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/elk/proxy/graph/ElkEdge.java:9-40 */
class EngineEdge extends EngineElement<TrueEdge> implements ElkEdge {
  /** `new ElkNode(getContainingNode())`: the proxy's `Objects.requireNonNull` throws on null. */
  getContainingNode(): ElkNode {
    const node = this.obj.getContainingNode();
    if (node === null) throw new Error('NullPointerException: edge has no containing node');
    return this.owner.node(node);
  }
  getSections(): readonly ElkEdgeSection[] {
    return [...this.obj.getSections()].map((section) => this.owner.section(section));
  }
  isHierarchical(): boolean {
    throw new Error(UNSUPPORTED_OPERATION);
  }
}

class ElkEngineBackend implements ElkBackend {
  /** True object → its one wrapper (D1 Identity). */
  private readonly wrappers = new WeakMap<object, object>();

  constructor(readonly module: ElkEngineModule) {}

  createGraph(): ElkNode {
    return this.node(this.module.ElkGraphUtil.createGraph());
  }

  createNode(root: ElkNode): ElkNode {
    return this.node(this.module.ElkGraphUtil.createNode(this.own(root).obj));
  }

  /** Both upstream overloads (`ElkGraphUtil.java:9-15`). */
  createLabel(owner: ElkEdge | ElkNode): ElkLabel {
    return this.label(this.module.ElkGraphUtil.createLabel(this.ownElement(owner).obj));
  }

  /** ELK's `createSimpleEdge` sets source and target, then `updateContainment`. */
  createSimpleEdge(node1: ElkNode, node2: ElkNode): ElkEdge {
    const edge = this.module.ElkGraphUtil.createSimpleEdge(this.own(node1).obj, this.own(node2).obj);
    return this.wrap(edge, () => new EngineEdge(this, edge));
  }

  /** `new RecursiveGraphLayoutEngine().layout(root, new NullElkProgressMonitor())` (`CucaDiagramFileMakerElk.java:493`). */
  layout(root: ElkNode): void {
    const trueRoot = this.own(root).obj;
    ensureLayeredRegistered(this.module);
    try {
      new this.module.RecursiveGraphLayoutEngine().layout(trueRoot, new NullElkProgressMonitor());
    } catch (cause) {
      throw new ElkBackendError('elk-engine layout failed', { cause });
    }
  }

  node(obj: TrueNode): EngineNode {
    return this.wrap(obj, () => new EngineNode(this, obj));
  }

  label(obj: TrueLabel): EngineLabel {
    return this.wrap(obj, () => new EngineLabel(this, obj));
  }

  section(obj: TrueEdgeSection): EngineEdgeSection {
    return this.wrap(obj, () => new EngineEdgeSection(this, obj));
  }

  bendPoint(obj: TrueBendPoint): EngineBendPoint {
    return this.wrap(obj, () => new EngineBendPoint(obj));
  }

  private wrap<W extends object>(obj: object, create: () => W): W {
    const existing = this.wrappers.get(obj) as W | undefined;
    if (existing !== undefined) return existing;
    const wrapper = create();
    this.wrappers.set(obj, wrapper);
    return wrapper;
  }

  private own(node: ElkNode): EngineNode {
    if (node instanceof EngineNode && node.owner === this) return node;
    throw new ElkBackendError(NOT_OURS);
  }

  private ownElement(element: ElkNode | ElkEdge): EngineNode | EngineEdge {
    if (element instanceof EngineEdge && element.owner === this) return element;
    return this.own(element as ElkNode);
  }
}

/**
 * A backend over an imported `@knowvah/elk-engine` module namespace. Builds
 * nothing until used; `LayeredMetaDataProvider` is registered at the first
 * `layout`.
 */
export function createElkEngineBackend(module: ElkEngineModule): ElkBackend {
  return new ElkEngineBackend(module);
}
