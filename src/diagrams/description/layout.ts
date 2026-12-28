/**
 * The layout of a descriptive diagram (component, use case, deployment): the core svek maker's pass
 * (`description-svek-pass.ts`, from `CucaDiagram.java:462-494`), as the geometry description's renderer draws.
 */
import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import { isDisplayPositionedNull } from '../../core/annotations/index.js';
import { CUCA_DOCUMENT_MARGIN } from '../../core/document-margin.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import { IllegalStateException } from '../../core/real/AbstractReal.js';
import { DEGENERATED_DELTA, EntityImageDegenerated } from '../../core/svek/EntityImageDegenerated.js';
import { EntityImageSimpleEmpty, SIMPLE_EMPTY_SIZE } from '../../core/svek/EntityImageSimpleEmpty.js';
import { INK_DELTA } from '../../core/svek/SvekResult.js';
import type { Theme } from '../../core/theme.js';
import type { DescriptionDiagramAST } from './ast.js';
import type { DescriptionDiagram } from './DescriptionDiagram.js';
import { nodeGeoContext, nodeGeoOf, type NodeGeoContext } from './description-node-geo.js';
import { layoutSvekPass } from './description-svek-pass.js';
import type { Bbox, DescriptionGeometry } from './layout-helpers-types.js';
import { applyPackageStyle } from './layout-package-style.js';

export type { DescriptionNodeGeo, DescriptionGeometry } from './layout-helpers-types.js';

/** What every geometry carries over from the AST. */
function carriedFields(
  ast: DescriptionDiagramAST,
): Pick<DescriptionGeometry, 'diagram' | 'seed' | 'sprites' | 'scale'> {
  return {
    ...(ast.diagram !== undefined ? { diagram: ast.diagram } : {}),
    ...(ast.seed !== undefined ? { seed: ast.seed } : {}),
    ...(ast.sprites !== undefined ? { sprites: ast.sprites } : {}),
    ...(ast.scale !== undefined ? { scale: ast.scale } : {}),
  };
}

/**
 * A diagram that draws nothing. `EntityImageSimpleEmpty` is 10x10 (`GraphvizImageBuilder.java:168`); a diagram with
 * no node at all has no upstream image and keeps the ink plus 15 `SvekResult#calculateDimension` adds
 * (`SvekResult.java:126-135`). No jar source reaches either: a description diagram with no entity is a class diagram.
 */
function emptyGeometry(ast: DescriptionDiagramAST, size: number): DescriptionGeometry {
  const block = { preChromeWidth: size, preChromeHeight: size };
  return { totalWidth: 0, totalHeight: 0, nodes: [], ...block, ...carriedFields(ast) };
}

/** The parsed diagram a layout runs on. */
export function diagramOf(ast: DescriptionDiagramAST): DescriptionDiagram {
  if (ast.diagram === undefined)
    throw new IllegalStateException('a description layout without its parsed DescriptionDiagram');
  return ast.diagram;
}

/** The lone leaf's geo, with the image `EntityImageDegenerated` wraps; a note is still the renderer's (#304). */
function degenerateLeafGeo(leaf: Entity, image: EntityImageDegenerated, box: Bbox, ctx: NodeGeoContext) {
  const geo = nodeGeoOf(leaf, box, ctx);
  if (leaf.getLeafType() !== LeafType.NOTE) geo.image = image.getOrig();
  return geo;
}

/** The one root leaf `EntityImageDegenerated` draws, at its `delta`. @see EntityImageDegenerated.java:53, 87-93 */
function degenerateGeometry(
  ast: DescriptionDiagramAST,
  image: EntityImageDegenerated,
  measurer: StringMeasurer,
  ctx: NodeGeoContext,
): DescriptionGeometry {
  const [leaf] = diagramOf(ast).leafs();
  if (leaf === undefined) throw new IllegalStateException('a degenerate description pass without its one leaf');
  const dim = image.calculateDimension(new MeasurerStringBounder(measurer));
  const size = { width: dim.getWidth() - DEGENERATED_DELTA * 2, height: dim.getHeight() - DEGENERATED_DELTA * 2 };
  return {
    totalWidth: dim.getWidth() + CUCA_DOCUMENT_MARGIN.left + CUCA_DOCUMENT_MARGIN.right,
    totalHeight: dim.getHeight() + CUCA_DOCUMENT_MARGIN.top + CUCA_DOCUMENT_MARGIN.bottom,
    nodes: [degenerateLeafGeo(leaf, image, { x: DEGENERATED_DELTA, y: DEGENERATED_DELTA, ...size }, ctx)],
    degenerate: true,
    ...carriedFields(ast),
  };
}

/**
 * Lays out a descriptive diagram.
 *
 * A layout mutates `ast.diagram`, as upstream's does (`CucaDiagram.java:462-465`): the phantom groups are built, an
 * empty group is muted to a leaf, and `sametail` is resolved. Lay each parse out once: a second layout of the same
 * AST prints an empty package in a different order.
 */
export function layoutDescription(
  authoredAst: DescriptionDiagramAST,
  theme: Theme,
  measurer: StringMeasurer,
): DescriptionGeometry {
  // `skinparam packagestyle`: the `package` keyword's group symbol (`CommandPackageWithUSymbol.java:194`).
  const ast = { ...authoredAst, nodes: applyPackageStyle(authoredAst.nodes, theme) };
  if (ast.nodes.length === 0) return emptyGeometry(ast, INK_DELTA);
  const diagram = diagramOf(ast);

  const geoContext = nodeGeoContext(ast, theme.topurl);
  const mainframe = ast.annotations !== undefined && !isDisplayPositionedNull(ast.annotations.mainFrame);
  const pass = layoutSvekPass({ ast, diagram, theme, measurer, geoContext, mainframe });
  if (pass instanceof EntityImageDegenerated) return degenerateGeometry(ast, pass, measurer, geoContext);
  if (pass instanceof EntityImageSimpleEmpty) return emptyGeometry(ast, SIMPLE_EMPTY_SIZE);
  return {
    totalWidth: pass.block.width + CUCA_DOCUMENT_MARGIN.left + CUCA_DOCUMENT_MARGIN.right,
    totalHeight: pass.block.height + CUCA_DOCUMENT_MARGIN.top + CUCA_DOCUMENT_MARGIN.bottom,
    nodes: pass.nodes,
    lines: pass.lines,
    preChromeWidth: pass.block.width,
    preChromeHeight: pass.block.height,
    ...(pass.frameInk !== undefined ? { frameInk: pass.frameInk } : {}),
    ...carriedFields(ast),
  };
}
