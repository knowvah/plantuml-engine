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
import { renderSync } from '../../src/index.js';
import { VERSION_PLACEHOLDER } from '../../src/core/klimt/document-shell.js';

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
