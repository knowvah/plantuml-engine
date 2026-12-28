/**
 * The xdot side of the block pipeline (ADR-004): what `renderXdotSync` and `renderXdot` make of one block.
 *
 * The drawing is recorded once as a display list, and the list is lowered to xdot steps (decision 6). No SVG
 * is built: `plugin.render` is never called.
 *
 * Upstream PlantUML has no such output.
 */
import type { BlockOutput } from '../block-output.js';
import type { DiagramPlugin } from '../dispatcher-types.js';
import { getNoValidStartMessage } from '../error/error-diagrams.js';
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
import type { XdotPicture } from './xdot-picture.js';
import { isIncludeError, xdotError, xdotErrorOf, type XdotResult } from './xdot-result.js';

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
  const position = last?.getLocation()?.getPosition();
  const reason = isIncludeError(failure.cause) ? 'include' : 'source';
  return xdotError(reason, last?.getPreprocessorError() ?? '', position === undefined ? undefined : position + 1);
}

/**
 * A plugin draws xdot through `xdotPicture`. `!pragma layout elk` is not decided (ADR-004, "Not decided here"):
 * the ELK maker's drawing has no boxes to join, so such a diagram is unsupported too.
 */
function isUnsupported(plugin: DiagramPlugin, ast: unknown): boolean {
  if (plugin.xdotPicture === undefined) return true;
  return 'requiresElk' in plugin && plugin.requiresElk?.(ast) === true;
}

export const XDOT_OUTPUT: BlockOutput<XdotResult> = {
  noValidStart: (unclosedDiagramType) => xdotError('source', getNoValidStartMessage(unclosedDiagramType)),
  sourceError: (_source, err) => xdotErrorOf(err),
  preprocessorError,
  empty: () => graphResult(EMPTY_GRAPH),
  refuse: (plugin, ast) => (isUnsupported(plugin, ast) ? { kind: 'unsupported', diagramType: plugin.type } : undefined),
  // `refuse` let the block through, so the plugin has the method.
  drawn: (ctx, geo) => xdotOf(ctx.plugin.xdotPicture!(geo, ctx.theme, ctx.measurer), ctx.measurer),
  blockError: (_block, err) => xdotErrorOf(err),
};
