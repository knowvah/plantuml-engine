/**
 * dsd: a description diagram handed straight to the core svek driver, for the tests of what core prints before the
 * engine itself lays out through it. Every leaf answers a fixed stand-in image, so no expected value depends on a
 * description sizer.
 */
import type { Entity } from '../../src/core/abel/Entity.js';
import { isPort } from '../../src/core/abel/EntityPosition.js';
import { XDimension2D } from '../../src/core/klimt/geom/XDimension2D.js';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import { CucaDiagramFileMakerSvek } from '../../src/core/svek/CucaDiagramFileMakerSvek.js';
import type { GraphvizImage } from '../../src/core/svek/GraphvizImageBuilder.js';
import { Margins } from '../../src/core/svek/image/EntityImageDescriptionSupport.js';
import { ShapeType } from '../../src/core/svek/ShapeType.js';
import { svekDriverSeamsOf } from '../../src/core/svek/svek-driver-seams.js';
import type { SvekNodeImage } from '../../src/core/svek/SvekNode.js';
import type { DescriptionDiagram } from '../../src/diagrams/description/DescriptionDiagram.js';
import { captureGraphs } from './capture-graphs.js';
import { parseDescriptionLines } from './description-parse.js';

/** The stand-in leaf's size, and a port's (`EntityPosition.RADIUS * 2`). */
export const STUB_LEAF = { width: 100, height: 40 };
const STUB_PORT = 12;

/** The diagram `lines` parse to. */
export function descriptionDiagramOf(...lines: string[]): DescriptionDiagram {
  const ast = parseDescriptionLines(...lines);
  return ast.nodes.find((n) => n.entity !== undefined)!.entity!.getDiagram() as DescriptionDiagram;
}

/** A leaf of the stand-in size; a port is its marker, `portLabelWidth` its label's. */
function stubLeafImage(entity: Entity, portLabelWidth: number): SvekNodeImage {
  const port = isPort(entity.getEntityPosition());
  return {
    calculateDimension: () =>
      port ? new XDimension2D(STUB_PORT, STUB_PORT) : new XDimension2D(STUB_LEAF.width, STUB_LEAF.height),
    drawU: () => undefined,
    getShapeType: () => (port ? ShapeType.RECTANGLE_PORT : ShapeType.RECTANGLE),
    getShield: () => Margins.NONE,
    getOverscanX: () => 0,
    isHidden: () => false,
    getMaxWidthFromLabelForEntryExit: () => portLabelWidth,
  };
}

export interface CoreDotOptions {
  /** What every port answers for its label's width. */
  readonly portLabelWidth?: number;
}

/** The graph the core driver lays `lines` out with, its diagram, and the id of a name in it. */
export function coreDotOf(lines: readonly string[], options: CoreDotOptions = {}) {
  const diagram = descriptionDiagramOf(...lines);
  const portLabelWidth = options.portLabelWidth ?? 0;
  let block: GraphvizImage | undefined;
  const graphs = captureGraphs(() => {
    block = new CucaDiagramFileMakerSvek(diagram).getTextBlock({
      ...svekDriverSeamsOf(new DeterministicMeasurer()),
      leafImageOf: (entity) => stubLeafImage(entity, portLabelWidth),
    });
  });
  const all = [...diagram.leafs(), ...diagram.groups()];
  const uid = (name: string): string => all.find((e) => e.getName() === name)!.getUid();
  return { graph: graphs.at(-1)!, diagram, uid, block: block! };
}
