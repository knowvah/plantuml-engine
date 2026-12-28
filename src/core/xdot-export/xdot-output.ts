/**
 * The xdot side of the block pipeline (ADR-004): what the `renderXdot…` functions make of one block.
 *
 * The drawing is recorded once as a display list, and the list is lowered to xdot steps (decision 6). No SVG
 * is built: `plugin.render` is never called.
 *
 * Upstream PlantUML has no such output.
 */
import { annotationsOf, spritesOf } from '../annotations/of-ast.js';
import { resolveAnnotationStyles } from '../annotations/style.js';
import { pagesOf, withPages, type BlockOutput, type PageContext } from '../block-output.js';
import type { BlockUmlOk } from '../BlockUmlBuilder.js';
import { DiagramType as UpstreamDiagramType } from '../diagram-type-set.js';
import type { DiagramPlugin } from '../dispatcher-types.js';
import { getNoValidStartMessage } from '../error/error-diagrams.js';
import { PSystemWelcome } from '../error/PSystemWelcome.js';
import type { IncludeFailure } from '../include-resolver.js';
import { Back } from '../klimt/Back.js';
import { Fore } from '../klimt/Fore.js';
import { driverBounderFor } from '../klimt/drawing/ink-walk.js';
import { replay } from '../klimt/drawing/xdot/display-list.js';
import { UGraphicRecorder } from '../klimt/drawing/xdot/u-graphic-recorder.js';
import { UGraphicXdot } from '../klimt/drawing/xdot/u-graphic-xdot.js';
import { URectangle } from '../klimt/shape/URectangle.js';
import type { StringMeasurer } from '../measurer.js';
import type { PreprocessorFailure } from '../preprocessor.js';
import { writeXdot } from '../xdot/xdot-writer.js';
import type { XdotGraph } from '../xdot/xdot-types.js';
import { buildXdotGraph, elementNodeCount } from './xdot-graph.js';
import { withPageParts } from './xdot-page.js';
import type { XdotPicture } from './xdot-picture.js';
import { isIncludeError, messageOf, xdotError, xdotErrorOf, type XdotResult } from './xdot-result.js';

/** A block with no line: a graph with nothing in it. */
const EMPTY_GRAPH: XdotGraph = {
  width: 0,
  height: 0,
  attributes: {},
  draw: [],
  label: [],
  clusters: [],
  nodes: [],
  edges: [],
};

function graphResult(graph: XdotGraph): XdotResult {
  return { kind: 'graph', xdot: writeXdot(graph), nodes: elementNodeCount(graph), edges: graph.edges.length };
}

/**
 * The page's background, as the first thing drawn. `SvgGraphics` states it on the root element and no drawing
 * call makes it, so it is drawn here, as `dot -Txdot` draws a graph's `bgcolor`. A transparent one draws nothing.
 */
function drawBackground(ug: UGraphicXdot, picture: XdotPicture): void {
  const { backcolor } = picture.option;
  if (backcolor === undefined || picture.width <= 0 || picture.height <= 0) return;
  ug.apply(new Back(backcolor)).apply(new Fore('none')).draw(URectangle.build(picture.width, picture.height));
}

/** The xdot result of a picture. */
export function xdotOf(picture: XdotPicture, measurer: StringMeasurer): XdotResult {
  const bounder = driverBounderFor(measurer);
  const recorder = UGraphicRecorder.build(picture.option, bounder, measurer);
  picture.draw(recorder);

  const xdot = UGraphicXdot.build(picture.option, bounder, measurer);
  drawBackground(xdot, picture);
  replay(recorder.getDisplayList(), xdot);
  const { width, height, elements, links } = picture;
  const [layers, images] = [xdot.getLayers(), xdot.getImages()];
  return graphResult(buildXdotGraph({ width, height, layers, images, elements, links }));
}

/**
 * The message `TimLoader#load` left on the last line it ran, and that line's place in the source: what
 * `PSystemErrorPreprocessor` prints. What the interpreter threw says whether an include is the reason.
 */
function preprocessorError(failure: PreprocessorFailure): XdotResult {
  const last = failure.trace.at(-1);
  // The last line may be one of an included file, or of the body of a procedure: the document line that called
  // for it is the one in the caller's source.
  const position = failure.callerPosition ?? last?.getLocation()?.getPosition();
  const reason = isIncludeError(failure.cause) ? 'include' : 'source';
  return xdotError(reason, last?.getPreprocessorError() ?? '', position);
}

/** The includes are read before any block is, so a failure there says nothing else of the source. */
function includeError(source: string, failure: IncludeFailure): XdotResult {
  // A source that is not a string fails there first, and is no fault of an include.
  if (typeof source !== 'string') return xdotErrorOf(failure.error);
  return xdotError('include', messageOf(failure.error), failure.line);
}

function unsupported(diagramType: DiagramPlugin['type']): XdotResult {
  return { kind: 'unsupported', diagramType };
}

/**
 * A plugin draws xdot through `xdotPicture`. `!pragma layout elk` is not decided (ADR-004, "Not decided here"):
 * the ELK maker's drawing has no boxes to join, so such a diagram is unsupported too.
 */
function isUnsupported(plugin: DiagramPlugin, ast: unknown): boolean {
  if (plugin.xdotPicture === undefined) return true;
  return 'requiresElk' in plugin && plugin.requiresElk?.(ast) === true;
}

/**
 * What a block is, once its plugin is known and before it is laid out. The Welcome page is what the jar draws
 * for a block with no line (`PSystemWelcomeFactory.java:49-56`): the author drew nothing, so it is an empty graph.
 */
function refuse(plugin: DiagramPlugin, ast: unknown): XdotResult | undefined {
  if (ast instanceof PSystemWelcome) return graphResult(EMPTY_GRAPH);
  return isUnsupported(plugin, ast) ? unsupported(plugin.type) : undefined;
}

/**
 * `@startdot` holds the author's own DOT, which a caller can open as it is. So such a block is unsupported
 * whatever it holds, also where this library would refuse it: no header line, or nothing at all.
 */
function blockError(block: BlockUmlOk, err: unknown): XdotResult {
  if (block.source.types?.has(UpstreamDiagramType.DOT) === true) return unsupported('dot');
  return xdotErrorOf(err, block);
}

/**
 * The picture of a page of a laid-out block: the engine's, inside the page parts where it left any to draw
 * (#431). `ctx` and `ast` are the page's own, and `pageIndex` its number where the engine draws pages.
 */
export function pagePictureOf(ctx: PageContext, geo: unknown, ast: unknown, pageIndex?: number): XdotPicture {
  const { theme, measurer } = ctx;
  // `refuse` let the block through, so the plugin has the method.
  const picture = ctx.plugin.xdotPicture!(geo, theme, measurer, pageIndex);
  if (picture.block === undefined) return picture;
  // The page parts are drawn through the picture's colour mapper, so their styles are not mapped beforehand.
  const styles = resolveAnnotationStyles(theme, ctx.preprocessed, ctx.styleMap, 'asStyled');
  const parts = { annotations: annotationsOf(ast), styles, sprites: spritesOf(ast), theme, measurer };
  return withPageParts(picture, picture.block, parts);
}

export const XDOT_OUTPUT: BlockOutput<XdotResult> = {
  // The line is that of the `@start` whose `@end` is missing.
  noValidStart: ({ unclosedDiagramType, unclosedPosition }) =>
    xdotError('source', getNoValidStartMessage(unclosedDiagramType), unclosedPosition),
  sourceError: (_source, err) => xdotErrorOf(err),
  includeError,
  preprocessorError,
  empty: () => graphResult(EMPTY_GRAPH),
  refuse,
  drawn: (ctx, geo, ast) => xdotOf(pagePictureOf(ctx, geo, ast), ctx.measurer),
  blockError,
};

/**
 * Every page of a block (#432): the pages of the SVG functions, each as a graph. A block that gives no graph
 * (an error, or a diagram type that is not supported) is one result.
 */
export const XDOT_PAGES: BlockOutput<XdotResult[]> = withPages(XDOT_OUTPUT, (ctx, geo, ast) =>
  pagesOf(ctx, geo, ast).map((page) => xdotOf(pagePictureOf(page.ctx, geo, page.ast, page.index), ctx.measurer)),
);
