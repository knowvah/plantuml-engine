/**
 * The line loop of `SvekResult#drawU`: one drawing-half `SvekEdge` per solved `SvekEdgeLine`, translated by the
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
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekResult.java:91-100
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:882-924
 */
import type { Entity } from '../abel/Entity.js';
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import type { MagneticBorder } from '../klimt/geom/MagneticBorder.js';
import { UTranslate } from '../klimt/UTranslate.js';
import type { Bibliotekon } from './Bibliotekon.js';
import type { ClusterLayout } from './cluster-layout.js';
import { SvekEdge, type SvekEdgeInput } from './SvekEdge.js';
import { createSvekEdgeInput } from './svek-edge-input.js';
import type { SvekEdgeLine } from './svek-edge-line.js';
import { buildCluster } from './svek-result-cluster.js';
import type { SvekSkinParam } from './svek-skin-param.js';

/** What the line loop reads besides the `Bibliotekon`. */
export interface SvekResultEdgeContext {
  readonly diagramType: DiagramType;
  readonly skinParam: SvekSkinParam;
  readonly stringBounder: StringBounder;
}

/** The input of every line, from the solved, unmoved pass. */
export function edgeInputsOf(bibliotekon: Bibliotekon, ctx: SvekResultEdgeContext): Map<SvekEdgeLine, SvekEdgeInput> {
  const nodes = bibliotekon
    .allNodes()
    .map((n) => ({ x: n.getMinX(), y: n.getMinY(), width: n.getWidth(), height: n.getHeight() }));
  const borders = new Map<ClusterLayout, { box: unknown; border: MagneticBorder }>();
  const inputCtx = {
    ...ctx,
    nodes,
    nodeMagnetOf: (entity: Entity) => bibliotekon.getNode(entity)?.getMagneticBorder(),
    // Built when asked: the cluster box moves with the pass, as a node's does, so each is kept per box.
    magnetOf: (cluster: ClusterLayout): MagneticBorder => ({
      getForceAt: (position, stringBounder) => {
        const box = cluster.getRectangleArea();
        const kept = borders.get(cluster);
        const border =
          kept !== undefined && kept.box === box
            ? kept.border
            : buildCluster(cluster, ctx.diagramType, ctx.skinParam).getMagneticBorder();
        borders.set(cluster, { box, border });
        return border.getForceAt(position, stringBounder);
      },
    }),
  };
  const inputs = new Map<SvekEdgeLine, SvekEdgeInput>();
  for (const line of bibliotekon.allLines()) inputs.set(line, createSvekEdgeInput(line, inputCtx));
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
  for (const line of bibliotekon.allLines()) {
    const link = line.getLink();
    if (link.isInvis() || line.isOpale()) continue;

    const delta = line.getDelta();
    const x = autoLinkDx(line, bibliotekon, frameCorrection) + delta.x;
    const svekEdge = new SvekEdge(inputs.get(line)!);
    svekEdge.setSharedIds(ids);
    line.setDrawn(svekEdge);
    const ug2 = ug.apply(new UTranslate(x, delta.y));
    if (respectHidden && link.isHidden()) svekEdge.drawHiddenU(ug2);
    else svekEdge.drawU(ug2);
  }
}
