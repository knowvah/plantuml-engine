/**
 * Description diagrams as pictures for backend tests (ADR-004, #419): the geometry and theme the plugin
 * renders a source with, and the three ways of drawing them.
 */
import { vi } from 'vitest';
import { jarMeasurer } from '../../src/core/measurer-jar.js';
import type { StringMeasurer } from '../../src/core/measurer.js';
import type { Theme } from '../../src/core/theme.js';
import { driverBounderFor } from '../../src/core/klimt/drawing/ink-walk.js';
import { UGraphicSvg } from '../../src/core/klimt/drawing/svg/u-graphic-svg.js';
import { replay, type DisplayList } from '../../src/core/klimt/drawing/xdot/display-list.js';
import { UGraphicRecorder } from '../../src/core/klimt/drawing/xdot/u-graphic-recorder.js';
import { UGraphicXdot } from '../../src/core/klimt/drawing/xdot/u-graphic-xdot.js';
import { descriptionPlugin } from '../../src/diagrams/description/index.js';
import type { DescriptionGeometry } from '../../src/diagrams/description/layout.js';
import {
  descriptionPicture,
  renderDescription,
  type DescriptionPicture,
} from '../../src/diagrams/description/renderer.js';
import { renderSync, renderXdotSync, type RenderOptions } from '../../src/index.js';
import { XDOT_OUTPUT, pagePictureOf, xdotOf } from '../../src/core/xdot-export/xdot-output.js';
import type { XdotPicture } from '../../src/core/xdot-export/xdot-picture.js';
import { VERSION_PLACEHOLDER } from '../../src/core/klimt/document-shell.js';
import { markDifferences, svgMarks, xdotMarks } from './xdot-marks.js';

export interface CapturedDescription {
  readonly geo: DescriptionGeometry;
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
  readonly picture: DescriptionPicture;
}

/** What the description plugin is asked to render for `source`. Throws when another plugin takes the source. */
export function captureDescription(source: string): CapturedDescription {
  const render = vi.spyOn(descriptionPlugin, 'render');
  let call: Parameters<typeof descriptionPlugin.render> | undefined;
  try {
    renderSync(source);
    call = render.mock.calls[0];
  } finally {
    render.mockRestore();
  }
  if (call === undefined) throw new Error('the description plugin did not render this source');
  const [geo, theme] = call;
  return { geo, theme, measurer: geo.measurer ?? jarMeasurer, picture: descriptionPicture(geo, theme) };
}

/** The SVG document of the picture, drawn straight into the SVG backend. */
export function directSvg(captured: CapturedDescription): string {
  return renderDescription(captured.geo, captured.theme, captured.measurer);
}

/** The calls the picture makes on a backend. */
export function recordPicture(captured: CapturedDescription): DisplayList {
  const { picture, measurer } = captured;
  const recorder = UGraphicRecorder.build(picture.option, driverBounderFor(measurer), measurer);
  picture.draw(recorder);
  return recorder.getDisplayList();
}

/** The SVG document that the recorded calls give when they are made on the SVG backend. */
export function replayedSvg(captured: CapturedDescription, list: DisplayList): string {
  const { geo, picture, measurer } = captured;
  const ug = UGraphicSvg.build(
    geo.seed ?? 0n,
    picture.option,
    VERSION_PLACEHOLDER,
    driverBounderFor(measurer),
    measurer,
  );
  replay(list, ug);
  return ug.getSvgString();
}

/** The xdot backend after the recorded calls were made on it. */
export function replayedXdot(captured: CapturedDescription, list: DisplayList): UGraphicXdot {
  const { picture, measurer } = captured;
  const ug = UGraphicXdot.build(picture.option, driverBounderFor(measurer), measurer);
  replay(list, ug);
  return ug;
}

/** A whole page as the xdot export draws it: the picture inside its page parts (#431). */
export interface CapturedPage {
  readonly picture: XdotPicture;
  readonly measurer: StringMeasurer;
}

/**
 * The page that `renderXdotSync` draws for `source`: the very picture it drew, not a second one of the same layout,
 * since a layout may not be drawn twice (`xdot-export/titled-xdot-picture.ts`). Throws when the source is not drawn.
 */
export function capturePage(source: string, options?: RenderOptions): CapturedPage {
  let page: CapturedPage | undefined;
  const drawn = vi.spyOn(XDOT_OUTPUT, 'drawn').mockImplementation((ctx, geo, ast) => {
    const picture = pagePictureOf(ctx, geo, ast);
    page ??= { picture, measurer: ctx.measurer };
    return xdotOf(picture, ctx.measurer);
  });
  try {
    renderXdotSync(source, options);
  } finally {
    drawn.mockRestore();
  }
  if (page === undefined) throw new Error('the xdot export did not draw this source');
  return page;
}

/** The xdot backend after the page was drawn on it, through the recorder as the export draws it. */
export function pageXdot({ picture, measurer }: CapturedPage): UGraphicXdot {
  const bounder = driverBounderFor(measurer);
  const recorder = UGraphicRecorder.build(picture.option, bounder, measurer);
  picture.draw(recorder);
  const ug = UGraphicXdot.build(picture.option, bounder, measurer);
  replay(recorder.getDisplayList(), ug);
  return ug;
}

/** The SVG puts each stacked page part in a group of its own; the xdot draws all of them on the page. */
const PART_GROUP = /^class=(?:title|header|footer|caption|legend)$/;

/**
 * Where the page that the xdot export draws for `source` differs from the SVG of `svgSource`, mark by mark: the
 * same source, unless the SVG must be asked of another (one without `scale`, which the xdot ignores). Throws when
 * the SVG has no mark, since then nothing was compared.
 */
export function pageDifferences(source: string, options?: RenderOptions, svgSource: string = source): string[] {
  const xdot = pageXdot(capturePage(source, options));
  const svg = svgMarks(renderSync(svgSource, options)).map((mark) =>
    PART_GROUP.test(mark.owner) ? { ...mark, owner: '(page)' } : mark,
  );
  if (svg.length === 0) throw new Error('the SVG of this source draws nothing');
  return markDifferences(svg, xdotMarks(xdot.getLayers(), xdot.getImages()));
}
