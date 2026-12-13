/**
 * dsd T12 (D3, D4): description laid out through the core svek maker. `CucaDiagramFileMakerSvek#getTextBlock` builds
 * the graph from the parsed `DescriptionDiagram`, sizing each leaf with description's own images (`leafImageOf`, D2),
 * and solves it. Description's renderer still draws the clusters and the leaves, so the ink walk that places the pass
 * is its own too (`minMaxOf`, D4); core draws the lines in both walks (`drawEdges`).
 *
 * The order is `SvekResult`'s (`SvekResult.java:69-135`): each drawing walk refits the port clusters
 * (`Cluster#drawU`), the first one measures the ink, then the pass moves once.
 *
 * Mutates the diagram, as upstream: the phantom groups are built and an empty group is muted to a leaf.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/CucaDiagramFileMakerSvek.java:59-88
 */
import type { InkBox } from '../../core/annotations/body-ink.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { driverBounderFor, runInkWalk } from '../../core/klimt/drawing/ink-walk.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import type { MinMax } from '../../core/klimt/geom/MinMax.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { CucaDiagramFileMakerSvek } from '../../core/svek/CucaDiagramFileMakerSvek.js';
import type { EntityImageDegenerated } from '../../core/svek/EntityImageDegenerated.js';
import type { EntityImageSimpleEmpty } from '../../core/svek/EntityImageSimpleEmpty.js';
import { IllegalStateException } from '../../core/real/AbstractReal.js';
import { INK_DELTA, SvekResult } from '../../core/svek/SvekResult.js';
import { svekDriverSeamsOf } from '../../core/svek/svek-driver-seams.js';
import { edgeInputsOf } from '../../core/svek/svek-result-edges.js';
import type { Theme } from '../../core/theme.js';
import type { DescriptionDiagramAST } from './ast.js';
import type { DescriptionDiagram } from './DescriptionDiagram.js';
import { descriptionLeafImageOf } from './description-leaf-image.js';
import { applyCallerLinkFonts, withCallerLinkLooks } from './description-caller-links.js';
import { callerNoteSkinParam } from './description-caller-note.js';
import type { NodeGeoContext } from './description-node-geo.js';
import type { DescriptionSvekLines } from './description-svek-lines.js';
import { fitClusters, indexPass, readNodes } from './description-svek-read.js';
import type { DescriptionNodeGeo } from './layout-helpers-types.js';
import { drawBody } from './renderer-draw-sequence.js';

/** What the pass is laid out and measured with. */
export interface SvekPassInput {
  readonly ast: DescriptionDiagramAST;
  readonly diagram: DescriptionDiagram;
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
  readonly geoContext: NodeGeoContext;
  /** Under a `mainframe` the chrome never asks the framed body its dimension, so the pass does not move. */
  readonly mainframe: boolean;
}

/** The solved and placed pass. */
export interface SvekPass {
  readonly nodes: DescriptionNodeGeo[];
  readonly lines: DescriptionSvekLines;
  /** `SvekResult#calculateDimension`'s return: the ink plus 15 (`SvekResult.java:133`). */
  readonly block: { readonly width: number; readonly height: number };
  /** The ink of the body as drawn, which a `mainframe` frames (`BigFrame.java:77-91`). */
  readonly frameInk?: InkBox;
}

/** What the first drawing walk leaves: the pass's lines and its measured ink. */
interface InkResult {
  readonly lines: DescriptionSvekLines;
  readonly minMax: MinMax;
}

/** The first drawing walk: the port clusters refitted, the lines' inputs built, and the ink of everything drawn. */
class InkPass {
  private walked: InkResult | undefined;

  constructor(
    private readonly input: SvekPassInput,
    private readonly stringBounder: StringBounder,
  ) {}

  /** The walk's result; the `minMaxOf` seam must have run (`SvekResult.java:129-132`). */
  result(): InkResult {
    if (this.walked === undefined) throw new IllegalStateException('description pass: minMaxOf never ran');
    return this.walked;
  }

  /** The `minMaxOf` seam (`SvekResult.java:129-132`). */
  walk(result: SvekResult): MinMax {
    const { diagram, theme, measurer, geoContext, ast } = this.input;
    const bibliotekon = result.getDotStringFactory().getBibliotekon();
    fitClusters(bibliotekon, this.stringBounder);
    const skinParam = diagram.getSkinParam();
    const edgeCtx = { diagramType: diagram.getDiagramType(), skinParam, stringBounder: this.stringBounder };
    const inputs = withCallerLinkLooks(edgeInputsOf(bibliotekon, edgeCtx), diagram, theme, edgeCtx);
    const index = indexPass(bibliotekon, geoContext);
    const lines = { bibliotekon, inputs, noteSkinParam: callerNoteSkinParam(skinParam, theme), ...index };
    const nodes = readNodes(lines, geoContext, this.stringBounder);
    const body = { nodes, lines, theme, sprites: ast.sprites };
    const minMax = runInkWalk((ug: UGraphic) => drawBody(ug, body, false), driverBounderFor(measurer), measurer);
    this.walked = { lines, minMax };
    return minMax;
  }
}

/**
 * Measures the pass and moves it. Under a `mainframe`, `DiagramChromeFactory#decorateWithFrame` never calls the framed
 * `SvekResult`'s `calculateDimension` (`DiagramChromeFactory.java:127, 315-319`), so the body keeps the svek frame.
 */
function placePass(result: SvekResult, ink: InkPass, input: SvekPassInput, sb: StringBounder): void {
  if (input.mainframe) ink.walk(result);
  else result.calculateDimension(sb);
}

function frameInkOf(minMax: MinMax): InkBox {
  return { minX: minMax.getMinX(), minY: minMax.getMinY(), maxX: minMax.getMaxX(), maxY: minMax.getMaxY() };
}

/**
 * Lays `input.diagram` out, or answers the image `GraphvizImageBuilder#buildImage` gives a diagram no engine lays out:
 * the degenerate leaf's (`:213-221`) or `EntityImageSimpleEmpty` (`:210-211`).
 */
export function layoutSvekPass(input: SvekPassInput): SvekPass | EntityImageDegenerated | EntityImageSimpleEmpty {
  const { ast, diagram, theme, measurer, geoContext } = input;
  applyCallerLinkFonts(diagram, theme);
  // `CucaDiagram#getTextBlock` builds the phantom groups before it picks a maker (`CucaDiagram.java:462-465`).
  diagram.eventuallyBuildPhantomGroups(undefined);
  const seams = svekDriverSeamsOf(measurer);
  const { stringBounder } = seams;
  const ink = new InkPass(input, stringBounder);
  const image = new CucaDiagramFileMakerSvek(diagram).getTextBlock({
    ...seams,
    leafImageOf: descriptionLeafImageOf(ast, theme, measurer),
    minMaxOf: (result) => ink.walk(result),
    svekFrame: true,
  });
  if (!(image instanceof SvekResult)) return image;

  placePass(image, ink, input, stringBounder);
  const { lines, minMax } = ink.result();
  const { bibliotekon } = lines;
  // The draw walk's own refit, after the ink walk's (`Cluster.java:346-347`).
  fitClusters(bibliotekon, stringBounder);
  const dim = minMax.getDimension().delta(INK_DELTA, INK_DELTA);
  return {
    nodes: readNodes(lines, geoContext, stringBounder),
    lines,
    block: { width: dim.getWidth(), height: dim.getHeight() },
    ...(input.mainframe ? { frameInk: frameInkOf(minMax) } : {}),
  };
}
