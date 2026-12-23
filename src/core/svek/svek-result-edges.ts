/**
 * `SvekResult#computeKal` and the line loop of `SvekResult#drawU`: one drawing-half `SvekEdge` per solved `SvekEdgeLine`, translated by the
 * line's accumulated `moveDelta` (and, for a group's auto-link, the cluster's width), sharing one id set.
 *
 * Port-only:
 * - the `SvekEdgeInput` of a line is built once, at the first draw: that is `calculateDimension`'s ink walk, before
 *   its `moveDelta`, so the node boxes `manageCollision` reads share the solved points' frame, as upstream's `solve`
 *   builds them (`DotStringFactory.java:457-458`). The magnetic borders are read at the draw, as upstream's are.
 * - a hidden link draws `drawHiddenU` (its comment only), where upstream applies `UHidden.HIDDEN`; the ink walk passes
 *   `respectHidden` false and draws it whole, as `LimitFinder#apply` takes `UHidden` and still measures
 *   (`LimitFinder.java:79`). An invisible or opale line draws nothing (`SvekEdge#drawU` returns, `SvekEdge.java:884-888`).
 * - positions are the svek frame less `originShift` (`DotStringFactory#getOriginShift`); see {@link autoLinkDx}.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekResult.java:91-109
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:882-924
 */
import { LeafType } from '../abel/LeafType.js';
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import type { DotPath } from '../klimt/shape/DotPath.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import type { MagneticBorder } from '../klimt/geom/MagneticBorder.js';
import { SmetanaEdge } from '../sdot/SmetanaEdge.js';
import type { Bibliotekon } from './Bibliotekon.js';
import type { ClusterLayout } from './cluster-layout.js';
import { SvekEdge, type SvekEdgeInput } from './SvekEdge.js';
import { cornerRadiusOf, createSvekEdgeInput, type SvekEdgeInputContext } from './svek-edge-input.js';
import type { SvekEdgeLine } from './svek-edge-line.js';
import { buildCluster } from './svek-result-cluster.js';
import type { SvekSkinParam } from './svek-skin-param.js';

/** What the line loop reads besides the `Bibliotekon`. */
export interface SvekResultEdgeContext {
  readonly diagramType: DiagramType;
  readonly skinParam: SvekSkinParam;
  readonly stringBounder: StringBounder;
  /** `DotStringFactory#getOriginShift` of the pass; absent is none. */
  readonly originShift?: { readonly x: number; readonly y: number } | undefined;
}

/**
 * A half lollipop opens towards its line: each hears the angle the line, shortened for its decorations, reaches it at.
 * Upstream's last step of `solveLine`; here the first read of the solved line, before anything draws.
 * @see SvekEdge.java:766-770
 */
function addImpacts(line: SvekEdgeLine, dotPathOf: () => DotPath, bibliotekon: Bibliotekon): void {
  const link = line.getLink();
  const [entity1, entity2] = [link.getEntity1(), link.getEntity2()];
  const half1 = entity1.getLeafType() === LeafType.LOLLIPOP_HALF;
  const half2 = entity2.getLeafType() === LeafType.LOLLIPOP_HALF;
  if (!half1 && !half2) return;

  const dotPath = dotPathOf();
  // A half end of a solved line is a leaf of the pass, so it has a node.
  if (half1) bibliotekon.getNode(entity1)!.addImpact(dotPath.getStartAngle() + Math.PI);
  if (half2) bibliotekon.getNode(entity2)!.addImpact(dotPath.getEndAngle());
}

/** What the lines' inputs read of the pass. */
function inputContextOf(bibliotekon: Bibliotekon, ctx: SvekResultEdgeContext): SvekEdgeInputContext {
  const borders = new Map<ClusterLayout, { box: unknown; border: MagneticBorder }>();
  // Built when asked: the cluster box moves with the pass, as a node's does, so each is kept per box.
  const borderOf = (cluster: ClusterLayout): MagneticBorder => {
    const box = cluster.getRectangleArea();
    const kept = borders.get(cluster);
    if (kept !== undefined && kept.box === box) return kept.border;

    const border = buildCluster(cluster, ctx.diagramType, ctx.skinParam).getMagneticBorder();
    borders.set(cluster, { box, border });
    return border;
  };
  return {
    ...ctx,
    nodes: bibliotekon
      .allNodes()
      .map((n) => ({ x: n.getMinX(), y: n.getMinY(), width: n.getWidth(), height: n.getHeight() })),
    nodeMagnetOf: (entity) => bibliotekon.getNode(entity)?.getMagneticBorder(),
    nodeAreaOf: (entity) => bibliotekon.getNode(entity)?.getRectangleArea(),
    magnetOf: (cluster) => ({
      getForceAt: (position, stringBounder) => borderOf(cluster).getForceAt(position, stringBounder),
    }),
    cornerRadius: cornerRadiusOf(ctx.skinParam),
  };
}

/** The input of every line, from the solved, unmoved pass. */
export function edgeInputsOf(bibliotekon: Bibliotekon, ctx: SvekResultEdgeContext): Map<SvekEdgeLine, SvekEdgeInput> {
  const inputCtx = inputContextOf(bibliotekon, ctx);
  const inputs = new Map<SvekEdgeLine, SvekEdgeInput>();
  for (const line of bibliotekon.allLines()) {
    if (line.getSolved() === undefined) continue;

    const input = createSvekEdgeInput(line, inputCtx);
    inputs.set(line, input);
    const dotPathOf = (): DotPath => new SvekEdge(input).getDotPath();
    line.setDrawnPath(dotPathOf);
    addImpacts(line, dotPathOf, bibliotekon);
  }
  return inputs;
}

/**
 * `link.isAutoLinkOfAGroup()`: `cl.width - (dotPath.start.x - cl.minX)`. The cluster box has moved by the ink shift
 * and the start has not, so once moved the jar's frame shows: off swimlanes our ink shift is the jar's plus
 * `originShift.x` (this frame is the svek frame less it), which `frameCorrection` takes back off.
 * @see SvekEdge.java:914-920
 */
function autoLinkDx(line: SvekEdgeLine, bibliotekon: Bibliotekon, frameCorrection: number): number {
  const link = line.getLink();
  if (!link.isAutoLinkOfAGroup()) return 0;

  const cl = bibliotekon.getCluster(link.getEntity1());
  if (cl === undefined) return 0;

  const box = cl.getRectangleArea()!;
  const start = line.getSolved()!.points[0]!;
  return box.width - (start.x - box.x) - frameCorrection;
}

/**
 * Anchors every qualifier box on its line, then spreads those of each node. It runs at the start of each drawing of
 * the lines, the ink walk's included, and each run starts from the line ends the last one moved: a pass is walked
 * once and drawn once.
 * @see SvekResult.java:104-109
 */
function computeKal(bibliotekon: Bibliotekon): void {
  for (const line of bibliotekon.allLines()) line.computeKal();
  for (const node of bibliotekon.allNodes()) node.fixOverlap();
}

function isSmetana(line: SvekEdgeLine): boolean {
  return line.getLink().getEntity1().getDiagram().isUseSmetana();
}

/** The link's drawing: `CucaDiagramFileMakerSmetana.java:279-288` builds a `SmetanaEdge` where the svek maker's
 *  `SvekResult` draws the `SvekEdge` itself. */
function edgeOf(line: SvekEdgeLine, input: SvekEdgeInput): SvekEdge {
  return isSmetana(line) ? new SmetanaEdge(input) : new SvekEdge(input);
}

/**
 * Draws every visible line under `ug`. `frameCorrection` is {@link autoLinkDx}'s.
 * @param respectHidden `true` for the render, where a hidden line draws through `UHidden.HIDDEN` (`drawHiddenU`,
 *   `SvekResult.java:97`); `false` for the ink walk, whose `LimitFinder` takes `UHidden` and still measures the line
 *   (`LimitFinder.java:79`), so the walk draws it whole.
 */
export function drawEdges(
  ug: UGraphic,
  bibliotekon: Bibliotekon,
  inputs: ReadonlyMap<SvekEdgeLine, SvekEdgeInput>,
  frameCorrection: number,
  respectHidden = true,
): void {
  const ids = new Set<string>();
  computeKal(bibliotekon);
  for (const line of bibliotekon.allLines()) {
    const link = line.getLink();
    // No input: graphviz lost the line, whose `dotPath` is null upstream (SvekEdge.java:890-893).
    const input = inputs.get(line);
    if (link.isInvis() || line.isOpale() || input === undefined) continue;
    // `SmetanaEdge#drawU` returns at once (`SmetanaEdge.java:133-134`), so the ink walk does not measure it either.
    if (link.isHidden() && isSmetana(line)) continue;

    const delta = line.getDelta();
    const x = autoLinkDx(line, bibliotekon, frameCorrection) + delta.x;
    const svekEdge = edgeOf(line, input);
    svekEdge.setSharedIds(ids);
    line.setDrawn(svekEdge);
    if (respectHidden && link.isHidden()) svekEdge.drawHiddenU(ug, x, delta.y);
    else svekEdge.drawU(ug, x, delta.y);
  }
}
