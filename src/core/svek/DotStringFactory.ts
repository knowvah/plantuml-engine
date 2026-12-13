/**
 * DotStringFactory: the DOT of one svek pass and the read of its layout. `createDotString` assembles the
 * `DotInputGraph` the one dot-engine seam takes (sdc D2) from the pass's `Bibliotekon` — every `SvekNode`, every
 * opened cluster, every `SvekEdgeLine` — and `solve` moves each of them to where the layout put it.
 *
 * Port-only, by the seam:
 * - the graph lists the lines in `allLines` order; the seam splits `lines0`/`lines1` and prints the clusters between
 *   them (`printCluster1`/`printCluster2`, survey convention 2). `remincross`/`searchsize`, the `splines` lines
 *   (`dot-splines.ts`) and the swimlane `minPoint`/`maxPoint` ranks (`manageMinMaxCluster`) are the emitter's.
 * - `solve` reads the `DotLayoutResult` (`graph-layout-svek-read.ts`): a node's corner and polygon, a cluster's box
 *   and title table, a line's spline, all in the jar's svek frame less `originShift`. `SvgResult` has no port.
 * - `getGraphvizVersion` is the modern version (survey convention 4); `illegalDotExe` is false and `getDotExe` has
 *   no executor to name.
 * - `manageCollision` runs when the drawing half's input is built (`svek-edge-input.ts`), from the same node boxes.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/DotStringFactory.java:70-690
 */
import { layoutGraph } from '../graph-layout.js';
import type { DotLayoutResult } from '../graph-layout-result.types.js';
import { kermorNoteClusterId, type KermorNoteSlot } from '../graph-layout-build-kermor.js';
import type { DotInputGraph } from '../graph-layout.types.js';
import { Position } from '../abel/Position.js';
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import { DiagramType as UpstreamDiagramType } from '../diagram-type-set.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { Rankdir } from '../klimt/geom/Rankdir.js';
import { IllegalStateException, UnsupportedOperationException } from '../real/AbstractReal.js';
import { PragmaKey } from '../skin/PragmaKey.js';
import type { Bibliotekon } from './Bibliotekon.js';
import { clusterIdOf, printClusters } from './cluster-dot-string.js';
import type { ClusterLayout, ClusterPoint } from './cluster-layout.js';
import { alignEdgesAtLabelNodes } from './dot-string-factory-align.js';
import { DotMode } from './DotMode.js';
import { ShapeType } from './ShapeType.js';
import type { SvekEdgeLine } from './svek-edge-line.js';
import type { SvekSkinParam } from './svek-skin-param.js';
import { SvekTogethers } from './svek-togethers.js';
import { UnportedError } from './UnportedError.js';

/** The divisor of both dzetas (`max / 10`). @see DotStringFactory.java:126, 137 */
const DZETA_DIVISOR = 10;
/** The vertical divisor under `!pragma kermor on`. @see DotStringFactory.java:135-136 */
const VERTICAL_DZETA_DIVISOR_KERMOR = 100;
/** @see DotStringFactory.java:268-276 */
const MIN_RANKSEP_ACTIVITY = 40;
const MIN_RANKSEP_KERMOR = 40;
const MIN_RANKSEP = 60;
/** @see DotStringFactory.java:278-284 */
const MIN_NODESEP_ACTIVITY = 20;
const MIN_NODESEP = 35;
/** `DotSplines.ORTHO` (`skinparam linetype ortho`). @see DotSplines.java:39 */
const DOT_SPLINES_ORTHO = 'ortho';
/** `rankdir=LR;`, written under `Rankdir.LEFT_TO_RIGHT`. @see DotStringFactory.java:198-199 */
const RANKDIR_LR = 'LR';

/** The `getDotStringSkek` lines `createDotString` writes, by prefix. @see DotStringFactory.java:165-173 */
const RANKSEP_PREFIX = 'ranksep';
const NODESEP_PREFIX = 'nodesep';
const ASPECT_PREFIX = 'aspect=';
const RATIO_PREFIX = 'ratio=';

/** `GraphvizVersion`, as the seam answers it: the modern defaults (survey convention 4). @see GraphvizVersion.java */
export const SEAM_GRAPHVIZ_VERSION = {
  useShieldForQuantifier: false,
  useProtectionWhenThereALinkFromOrToGroup: true,
  useXLabelInsteadOfLabel: false,
  ignoreHorizontalLinks: false,
} as const;

/** The node shapes whose polygon `solve` keeps. @see DotStringFactory.java:432-439 */
const POLYGON_SHAPES: ReadonlySet<ShapeType> = new Set([ShapeType.OCTAGON, ShapeType.HEXAGON]);
/** The node shapes `solve` reads; any other (`PORT`) is an `IllegalStateException`. @see DotStringFactory.java:409-446 */
const SOLVED_SHAPES: ReadonlySet<ShapeType> = new Set([
  ShapeType.RECTANGLE,
  ShapeType.RECTANGLE_HTML_FOR_PORTS,
  ShapeType.RECTANGLE_WITH_CIRCLE_INSIDE,
  ShapeType.FOLDER,
  ShapeType.DIAMOND,
  ShapeType.RECTANGLE_PORT,
  ShapeType.ROUND_RECTANGLE,
  ShapeType.OCTAGON,
  ShapeType.HEXAGON,
  ShapeType.CIRCLE,
  ShapeType.OVAL,
]);

type SepAttrs = Pick<
  DotInputGraph,
  'nodeSep' | 'rankSep' | 'nodeSepExplicit' | 'rankSepExplicit' | 'omitSepAttrs' | 'aspect' | 'ratio'
>;

/** The computed `nodesep`/`ranksep`. */
interface Separators {
  readonly nodesep: number;
  readonly ranksep: number;
}

/** One solved cluster box of the seam's result. */
type SolvedCluster = NonNullable<DotLayoutResult['clusters']>[number];

/** The min corner of a kermor note table the seam placed: `getMinXY` of its polygon, `label` being its centre. */
function noteTableMin(clusters: ReadonlyMap<string, SolvedCluster>, id: string, slot: KermorNoteSlot): ClusterPoint {
  const label = clusters.get(kermorNoteClusterId(id, slot))?.label;
  if (label === undefined) throw new IllegalStateException(`Cannot find the ${slot} note table of cluster ${id}`);
  return { x: label.x - label.width / 2, y: label.y - label.height / 2 };
}

/** The TOP and BOTTOM note positions under kermor. @see DotStringFactory.java:468-478 */
function solveKermorNotes(cluster: ClusterLayout, id: string, clusters: ReadonlyMap<string, SolvedCluster>): void {
  const group = cluster.getGroup();
  if (group.getNotes(Position.TOP).length > 0) cluster.setNoteTopPosition(noteTableMin(clusters, id, 'top'));
  if (group.getNotes(Position.BOTTOM).length > 0) cluster.setNoteBottomPosition(noteTableMin(clusters, id, 'bottom'));
}

/** The first entry per id: what `find` over the list answered, indexed once per `solve`. */
function firstById<T extends { readonly id: string }>(entries: readonly T[]): ReadonlyMap<string, T> {
  const byId = new Map<string, T>();
  for (const entry of entries) if (!byId.has(entry.id)) byId.set(entry.id, entry);
  return byId;
}

/** The value of a `key=value;` DOT line. */
function valueOf(line: string): string {
  return line.slice(line.indexOf('=') + 1, line.endsWith(';') ? -1 : undefined);
}

/** @see DotStringFactory.java:70 */
export class DotStringFactory {
  private readonly diagramType: DiagramType;
  private readonly skinParam: SvekSkinParam;
  private readonly bibliotekon: Bibliotekon;
  private readonly root: ClusterLayout;
  private newrank = false;
  private dotInput: DotInputGraph | undefined;
  private originShift: { readonly x: number; readonly y: number } | undefined;
  private layoutResult: DotLayoutResult | undefined;

  /** @see DotStringFactory.java:77-82 */
  constructor(bibliotekon: Bibliotekon, root: ClusterLayout, diagramType: DiagramType, skinParam: SvekSkinParam) {
    this.bibliotekon = bibliotekon;
    this.skinParam = skinParam;
    this.diagramType = diagramType;
    this.root = root;
  }

  /** @see DotStringFactory.java:84-86 */
  getBibliotekon(): Bibliotekon {
    return this.bibliotekon;
  }

  /** The `newrank=true` fallback. @see DotStringFactory.java:98-100 */
  setNewrank(newrank: boolean): void {
    this.newrank = newrank;
  }

  /**
   * Every node and every visible line laid out. The seam's layout always places every node and edge of its input,
   * so this answers whether each has an entry in the result. @see DotStringFactory.java:105-116
   */
  isLayoutComplete(result: DotLayoutResult): boolean {
    const nodes = new Set(result.nodes.map((n) => n.id));
    const edges = new Set(result.edges.map((e) => e.id));
    return (
      this.bibliotekon.allNodes().every((node) => nodes.has(node.getUid())) &&
      this.lines().every((line) => line.getLink().isInvis() || edges.has(line.id))
    );
  }

  private lines(): readonly SvekEdgeLine[] {
    return this.bibliotekon.allLines();
  }

  private isKermor(): boolean {
    return this.root.diagram.getPragma().isTrue(PragmaKey.KERMOR);
  }

  /** @see DotStringFactory.java:118-127 */
  private getHorizontalDzeta(stringBounder: StringBounder): number {
    let max = 0;
    for (const l of this.lines()) {
      const c = l.getHorizontalDzeta(stringBounder);
      if (c > max) max = c;
    }
    return max / DZETA_DIVISOR;
  }

  /** @see DotStringFactory.java:129-139 */
  private getVerticalDzeta(stringBounder: StringBounder): number {
    let max = 0;
    for (const l of this.lines()) {
      const c = l.getVerticalDzeta(stringBounder);
      if (c > max) max = c;
    }
    return max / (this.isKermor() ? VERTICAL_DZETA_DIVISOR_KERMOR : DZETA_DIVISOR);
  }

  /** @see DotStringFactory.java:141-158 */
  private getSeparators(stringBounder: StringBounder): Separators {
    let nodesep = this.getHorizontalDzeta(stringBounder);
    if (nodesep < this.getMinNodeSep()) nodesep = this.getMinNodeSep();
    if (this.skinParam.getNodesep() !== 0) nodesep = this.skinParam.getNodesep();

    let ranksep = this.getVerticalDzeta(stringBounder);
    if (ranksep < this.getMinRankSep()) ranksep = this.getMinRankSep();
    if (this.skinParam.getRanksep() !== 0) ranksep = this.skinParam.getRanksep();

    return { nodesep, ranksep };
  }

  /**
   * The `dotStrings` loop: `ranksep`/`nodesep` take the computed value, `aspect=`/`ratio=` are written verbatim; with
   * neither separator (a nested pass's empty `dotStrings`) none is written. @see DotStringFactory.java:163-173
   */
  private sepAttrs(stringBounder: StringBounder, dotStrings: readonly string[]): SepAttrs {
    const { nodesep, ranksep } = this.getSeparators(stringBounder);
    const attrs: SepAttrs = {};
    for (const s of dotStrings) {
      if (s.startsWith(RANKSEP_PREFIX)) {
        attrs.rankSep = ranksep;
        attrs.rankSepExplicit = true;
      } else if (s.startsWith(NODESEP_PREFIX)) {
        attrs.nodeSep = nodesep;
        attrs.nodeSepExplicit = true;
      } else if (s.startsWith(ASPECT_PREFIX)) attrs.aspect = valueOf(s);
      else if (s.startsWith(RATIO_PREFIX)) attrs.ratio = valueOf(s);
      else throw new UnportedError(`the DOT line ${s}`, 'DotStringFactory.java:170');
    }
    if (attrs.rankSep === undefined && attrs.nodeSep === undefined) attrs.omitSepAttrs = true;
    return attrs;
  }

  /**
   * The `DotInputGraph` of this pass (module comment).
   * @see DotStringFactory.java:141-233
   */
  createDotString(stringBounder: StringBounder, dotMode: DotMode, dotStrings: readonly string[]): DotInputGraph {
    // Code review: `addLine` drops an edge whose node is unknown, so nothing reaches this retry, and the
    // error names no edge. Revisit if the layout seam can lose a node or an edge.
    if (this.newrank)
      throw new UnportedError('newrank', 'the seam has no newrank attribute, DotStringFactory.java:175');
    const kermor = this.isKermor();
    const dotSplines = this.skinParam.getDotSplines();
    const xlabel = dotSplines === DOT_SPLINES_ORTHO || dotMode === DotMode.NO_LEFT_RIGHT_AND_XLABEL;
    const togethers = new SvekTogethers();
    const nodes = this.bibliotekon
      .allNodes()
      .map((node) => ({ ...node.appendShape(stringBounder), ...togethers.ofNode(node) }));
    const { clusters, specialPoints } = printClusters({
      bibliotekon: this.bibliotekon,
      diagramType: this.diagramType,
      kermor,
      notes: { skinParam: this.skinParam, stringBounder },
      togethers,
    });
    return {
      nodes: [...nodes, ...specialPoints],
      edges: this.lines().map((line) => line.appendLine(xlabel, stringBounder)),
      ...this.sepAttrs(stringBounder, dotStrings),
      // The jar writes `arrowtail=none,arrowhead=none` on every edge (`SvekEdge#appendLine`): drawn by the renderer.
      manualArrowheads: true,
      ...(this.skinParam.getRankdir() === Rankdir.LEFT_TO_RIGHT ? { rankDir: RANKDIR_LR } : {}),
      ...(dotSplines !== undefined ? { linetype: dotSplines } : {}),
      ...(kermor ? { kermor: true as const } : {}),
      ...(clusters.length > 0 ? { clusters } : {}),
      ...(togethers.all().length > 0 ? { togethers: togethers.all() } : {}),
    };
  }

  /** @see DotStringFactory.java:268-276 */
  private getMinRankSep(): number {
    if (this.diagramType === UpstreamDiagramType.ACTIVITY) return MIN_RANKSEP_ACTIVITY;
    if (this.isKermor()) return MIN_RANKSEP_KERMOR;
    return MIN_RANKSEP;
  }

  /** @see DotStringFactory.java:278-284 */
  private getMinNodeSep(): number {
    if (this.diagramType === UpstreamDiagramType.ACTIVITY) return MIN_NODESEP_ACTIVITY;
    return MIN_NODESEP;
  }

  /** The seam's graphviz (module comment). @see DotStringFactory.java:288-296 */
  getGraphvizVersion(): typeof SEAM_GRAPHVIZ_VERSION {
    return SEAM_GRAPHVIZ_VERSION;
  }

  /**
   * The layout of this pass's DOT, from the one dot-engine seam; `options.svekFrame` is `SvekDriverSeams`'.
   * @see DotStringFactory.java:308-329
   */
  getSvg(
    stringBounder: StringBounder,
    dotMode: DotMode,
    dotStrings: readonly string[],
    options: { readonly svekFrame?: boolean } = {},
  ): DotLayoutResult {
    this.dotInput = this.createDotString(stringBounder, dotMode, dotStrings);
    return layoutGraph(this.dotInput, { svekFrame: options.svekFrame === true });
  }

  /**
   * The graph the last `getSvg` laid out: what upstream's svek trace writes to `svek.dot` (`:325-331`), and what the
   * DOT-parity gates observe. `undefined` before the first `getSvg`.
   */
  getDotInput(): DotInputGraph | undefined {
    return this.dotInput;
  }

  /**
   * The layout `solve` read: upstream's `SvgResult`, which it parses and drops (`:393-492`). Port-only, for an engine
   * that still reads geometry the solved objects do not hold: state's composite read-back
   * (`state-svek-pass-read.ts#renamePass`) re-reads each pass for its own builders. Retired by #302/#303, when state's
   * clusters and leaves draw through core. `undefined` before `solve`.
   */
  getLayoutResult(): DotLayoutResult | undefined {
    return this.layoutResult;
  }

  /** There is no dot executable to be illegal. @see DotStringFactory.java:376-384 */
  illegalDotExe(): boolean {
    return false;
  }

  /** @see DotStringFactory.java:386-392 */
  getDotExe(): never {
    throw new UnsupportedOperationException('UnsupportedOperationException: the dot-engine seam has no executable');
  }

  /** @see DotStringFactory.java:393-492 */
  solve(result: DotLayoutResult): void {
    this.layoutResult = result;
    this.originShift = result.originShift;
    this.solveNodes(result);
    this.solveClusters(result);
    const edges = firstById(result.edges);
    for (const line of this.lines()) {
      const edge = edges.get(line.id);
      if (edge === undefined) throw new IllegalStateException(`Graphviz did not lay out edge ${line.id}`);
      line.solveLine(edge);
    }
    if (this.skinParam.getDotSplines() === DOT_SPLINES_ORTHO) alignEdgesAtLabelNodes(this.bibliotekon);
  }

  /** `node.moveDelta(min)`, and an octagon's or hexagon's polygon (already in the node frame). @see DotStringFactory.java:405-447 */
  private solveNodes(result: DotLayoutResult): void {
    const nodes = firstById(result.nodes);
    for (const node of this.bibliotekon.allNodes()) {
      const placed = nodes.get(node.getUid());
      if (placed === undefined) throw new IllegalStateException(`Graphviz did not lay out node ${node.getUid()}`);
      if (!SOLVED_SHAPES.has(node.getType())) throw new IllegalStateException(`${node.getType()} ${node.getUid()}`);
      node.moveDelta(placed.x, placed.y);
      if (POLYGON_SHAPES.has(node.getType()) && placed.polygon !== undefined) node.setPolygon(0, 0, placed.polygon);
    }
  }

  /** The box and the title table's min corner of each cluster not packed. @see DotStringFactory.java:450-475 */
  private solveClusters(result: DotLayoutResult): void {
    const clusters = firstById(result.clusters ?? []);
    for (const cluster of this.bibliotekon.allCluster()) {
      if (cluster.getGroup().isPacked()) continue;

      const id = clusterIdOf(this.bibliotekon, cluster);
      const box = clusters.get(id);
      if (box === undefined) throw new IllegalStateException(`Cannot find cluster ${id}`);
      cluster.setPosition(box.x, box.y, box.width, box.height);

      if (cluster.getTitleAndAttributeWidth() === 0 || cluster.getTitleAndAttributeHeight() === 0) continue;

      const { label } = box;
      if (label !== undefined)
        cluster.setTitlePosition({ x: label.x - label.width / 2, y: label.y - label.height / 2 });
      if (this.isKermor()) solveKermorNotes(cluster, id, clusters);
    }
  }

  /**
   * What `shiftToOrigin` took off the solved layout: positions here are the jar's svek frame less this. `SvekResult`
   * needs it where the frame shows (swimlanes draw from the svek frame's y = 0). `undefined` before `solve`, and for a
   * layout the seam did not shift.
   */
  getOriginShift(): { readonly x: number; readonly y: number } | undefined {
    return this.originShift;
  }

  /** @see DotStringFactory.java:678-689 */
  moveDelta(deltaX: number, deltaY: number): void {
    for (const sh of this.bibliotekon.allNodes()) sh.moveDelta(deltaX, deltaY);
    for (const line of this.lines()) line.moveDelta(deltaX, deltaY);
    for (const cl of this.bibliotekon.allCluster()) cl.moveDelta(deltaX, deltaY);
  }
}
