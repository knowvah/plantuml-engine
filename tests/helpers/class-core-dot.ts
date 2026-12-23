/**
 * csd: a class diagram handed straight to the core svek driver, for the tests of what core alone prints and draws. Each
 * leaf answers the size and shape of the node the class engine gave it, and draws its bare rectangle. A leaf with
 * member ports is given none.
 */
import type { Entity } from '../../src/core/abel/Entity.js';
import { LeafType } from '../../src/core/abel/LeafType.js';
import type { DotInputGraph, DotInputNode } from '../../src/core/graph-layout.js';
import { renderDrawableToFragment } from '../../src/core/klimt/document-shell-fragment.js';
import { MagneticBorderNone } from '../../src/core/klimt/geom/MagneticBorderNone.js';
import { XDimension2D } from '../../src/core/klimt/geom/XDimension2D.js';
import { URectangle } from '../../src/core/klimt/shape/URectangle.js';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import { MeasurerStringBounder } from '../../src/core/measurer-bounder.js';
import { CucaDiagramFileMakerSvek } from '../../src/core/svek/CucaDiagramFileMakerSvek.js';
import { EntityImageNoteSized } from '../../src/core/svek/image/EntityImageNoteSized.js';
import { ShapeType } from '../../src/core/svek/ShapeType.js';
import { svekDriverSeamsOf } from '../../src/core/svek/svek-driver-seams.js';
import type { SvekNodeImage } from '../../src/core/svek/SvekNode.js';
import { SvekResult } from '../../src/core/svek/SvekResult.js';
import type { ClassDiagram } from '../../src/diagrams/class/ClassDiagram.js';
import { renderSync } from '../../src/index.js';
import { captureGraphs } from './capture-graphs.js';
import { parseClassLines } from './class-parse.js';

/** Every string measured and laid out here is measured by this one. */
const MEASURER = new DeterministicMeasurer();
const FRAGMENT_SIZE = 4000;

const SHAPES: Readonly<Record<string, ShapeType>> = {
  rect: ShapeType.RECTANGLE,
  octagon: ShapeType.OCTAGON,
  hexagon: ShapeType.HEXAGON,
  diamond: ShapeType.DIAMOND,
  circle: ShapeType.CIRCLE,
  ellipse: ShapeType.OVAL,
  rounded: ShapeType.ROUND_RECTANGLE,
};

function shapeTypeOf(node: DotInputNode): ShapeType {
  if (node.isPort === true) return ShapeType.RECTANGLE_PORT;
  return SHAPES[node.shape ?? 'rect'] ?? ShapeType.RECTANGLE;
}

/** What core's `EntityImageProtected` adds to both sides of the image, which class's node already holds. */
const PROTECTED_BORDERS = 40;

function borderOf(entity: Entity): number {
  return entity.getNeighborhood() === undefined ? 0 : PROTECTED_BORDERS;
}

/** `getShield` is what core itself reserved on the entity (`EntityImageClass.java#getShield`), never class's margins. */
function leafImage(entity: Entity, node: DotInputNode, impacts?: number[]): SvekNodeImage {
  const width = node.width - borderOf(entity);
  const height = node.height - borderOf(entity);
  if (entity.getLeafType() === LeafType.NOTE)
    return new EntityImageNoteSized(entity, (entity.getDiagram() as ClassDiagram).getSkinParam(), { width, height });
  return {
    calculateDimension: () => new XDimension2D(width, height),
    drawU: (ug) => ug.draw(URectangle.build(width, height)),
    getShapeType: () => shapeTypeOf(node),
    getShield: () => entity.getMargins(),
    getOverscanX: () => 0,
    isHidden: () => entity.isHidden(),
    getMagneticBorder: () => new MagneticBorderNone(),
    getMaxWidthFromLabelForEntryExit: () => 0,
    addImpact: (angle) => void impacts?.push(angle),
  };
}

/** Where the `<g>` opening at `start` ends in `svg`. */
function endOfGroup(svg: string, start: number): number {
  const tag = /<g\b|<\/g>/g;
  tag.lastIndex = start;
  let depth = 0;
  for (let m = tag.exec(svg); m !== null; m = tag.exec(svg)) {
    depth += m[0] === '</g>' ? -1 : 1;
    if (depth === 0) return tag.lastIndex;
  }
  return svg.length;
}

function groupsOf(svg: string, opening: RegExp): string[] {
  return [...svg.matchAll(opening)].map((m) => svg.slice(m.index, endOfGroup(svg, m.index)));
}

/**
 * `svg` with each tag's attributes sorted and its `style` opened up. A fragment not yet through the document's writer
 * orders them as the shape set them.
 */
export function withSortedAttributes(svg: string): string {
  return svg.replace(/<(\w+)([^>]*?)(\/?)>/g, (_tag, name: string, attributes: string, close: string) => {
    const all = [...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].flatMap(([, key, value]) =>
      key === 'style'
        ? value!
            .split(';')
            .filter((d) => d !== '')
            .map((d) => d.replace(':', '='))
        : [`${key}=${value}`],
    );
    return `<${name} ${all.sort().join(' ')}${close}>`;
  });
}

/** Each link's comment and `<g class="link">` group in `svg`, in document order. */
export function linkGroups(svg: string): string[] {
  return groupsOf(svg, /<!--(?:reverse )?link [^>]*-->(?=<g class="link")/g);
}

/** Each `<g class="cluster">` group in `svg`, in document order. */
export function clusterGroups(svg: string): string[] {
  return groupsOf(svg, /<g class="cluster"/g);
}

/** The lines and polygons `svg` draws outside every entity, cluster and link: the neighbourhoods. */
export function neighborhoodShapes(svg: string): string[] {
  const groups = groupsOf(svg, /<g class="(?:entity|cluster|link)"/g);
  const rest = groups.reduce((left, group) => left.replace(group, ''), svg);
  return rest.match(/<(?:line|polygon) [^>]*>/g) ?? [];
}

export interface ClassCoreDot {
  readonly diagram: ClassDiagram;
  /** The graph the core driver built. */
  readonly graph: DotInputGraph;
  readonly result: SvekResult;
  /** The angles each leaf's image was told by `addImpact`, once the pass is measured. */
  readonly impactsOn: (name: string) => readonly number[];
  /** The entity `name`'s uid, which its node carries as id. */
  readonly uid: (name: string) => string;
  /** Core's lines after the ink walk and its one `moveDelta`, as class's renderer will splice them. */
  readonly drawLines: () => string[];
  /** Core's lines as the ink walk draws them, before anything is measured or moved. Call it first and once. */
  readonly drawFirstPass: () => string[];
  /** {@link neighborhoodShapes} of the same pass. */
  readonly drawNeighborhoods: () => string[];
  /** Core's clusters of the same pass. */
  readonly drawClusters: () => string[];
}

/** The diagram `lines` parse to. */
export function classDiagramOf(...lines: string[]): ClassDiagram {
  const ast = parseClassLines(...lines);
  const record = [...ast.classifiers, ...ast.namespaces, ...ast.notes].find((r) => r.entity !== undefined);
  return record!.entity!.getDiagram() as ClassDiagram;
}

/** `lines` laid out by the core driver alone, over the leaf sizes the class engine lays out with. */
export function classCoreDotOf(...lines: string[]): ClassCoreDot {
  const own = captureGraphs(() => {
    renderSync(['@startuml', ...lines, '@enduml'].join('\n'), { measurer: MEASURER });
  }).at(-1)!;
  const ast = parseClassLines(...lines);
  const nodeOf = new Map<Entity, DotInputNode>();
  for (const r of [...ast.classifiers, ...ast.namespaces, ...ast.notes]) {
    const node = own.nodes.find((n) => n.id === r.entity?.getUid());
    if (r.entity !== undefined && node !== undefined) nodeOf.set(r.entity, node);
  }
  const diagram = [...nodeOf.keys()][0]!.getDiagram() as ClassDiagram;
  const impacts = new Map([...nodeOf.keys()].map((entity) => [entity.getName(), [] as number[]]));
  let result: SvekResult | undefined;
  const graphs = captureGraphs(() => {
    const block = new CucaDiagramFileMakerSvek(diagram).getTextBlock({
      ...svekDriverSeamsOf(MEASURER),
      svekFrame: true,
      leafImageOf: (entity) => leafImage(entity, nodeOf.get(entity)!, impacts.get(entity.getName())),
    });
    if (block instanceof SvekResult) result = block;
  });
  const all = [...diagram.leafs(), ...diagram.groups()];
  return {
    diagram,
    graph: graphs.at(-1)!,
    result: result!,
    impactsOn: (name) => impacts.get(name)!,
    uid: (name) => all.find((e) => e.getName() === name)!.getUid(),
    drawLines: () => linkGroups(drawResult(result!)),
    drawNeighborhoods: () => neighborhoodShapes(drawResult(result!)),
    drawFirstPass: () => linkGroups(fragmentOf(result!)),
    drawClusters: () => clusterGroups(drawResult(result!)),
  };
}

/** The whole pass, measured then drawn, as `CucaDiagramFileMakerSvek#createFile` does. */
function drawResult(result: SvekResult): string {
  result.calculateDimension(new MeasurerStringBounder(MEASURER));
  return fragmentOf(result);
}

function fragmentOf(result: SvekResult): string {
  return renderDrawableToFragment(result, {
    uid: 'class-core-dot',
    width: FRAGMENT_SIZE,
    height: FRAGMENT_SIZE,
    measurer: MEASURER,
  }).body;
}
