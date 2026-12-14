/**
 * A port leaf's label width, which `SvekNode` pads its DOT table with. Port-only until the port image is core's (#303).
 *
 * Code review: tested only through whole renders (port-cluster-sokevu). Revisit if its measuring changes.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImagePort.java:90-94
 */
import { fontConfigurationOf } from '../../core/arrow-label-font.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import type { FontSpec, StringMeasurer } from '../../core/measurer.js';
import { buildTextBlock } from '../../core/svek/image/EntityImageDescriptionSupport.js';
import type { DescriptiveNode } from './ast.js';

/** The colour a width measure is given. */
const MEASURE_ONLY_COLOR = '#000000';

/** `EntityImagePort#getMaxWidthFromLabelForEntryExit` (`EntityImagePort.java:90-94`): the label block's width. */
export function portLabelWidthOf(node: DescriptiveNode, fontSpec: FontSpec, measurer: StringMeasurer): number {
  // dsw-T9: `EntityImagePort` sizes the label with `leaf.getDisplay().create(...)`
  // (AbstractEntityImageBorder.java:79-82) -- a multi-line TextBlock whose width is
  // the WIDEST line. `measurer.measure` is single-line (it sums the lines), so route
  // through `buildTextBlock`, the block the draw path (`drawPortFallback`) uses.
  // The width does not depend on the colour; the helper wants one.
  const font = fontConfigurationOf({ ...fontSpec, color: MEASURE_ONLY_COLOR });
  const block = buildTextBlock(node.display, font, HorizontalAlignment.CENTER);
  return block.calculateDimension(new MeasurerStringBounder(measurer)).getWidth();
}
