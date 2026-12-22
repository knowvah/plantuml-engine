/**
 * How far an `object`, `map` or `json` header's text reaches above its box. `LimitFinder#drawText`
 * (`LimitFinder.java:215-223`) does `y -= dim.getHeight() - 1.5` off the bounder's own height, unfloored: a 12 px
 * stereotype clears the rect's `y - 1` (`:185`) at `9.333 - 10.5 = -1.167`, and a 26 px name (`skin debug`, whose
 * object style has no `Padding`) at `22.222 - 24.5 = -2.278`.
 */
import type { StringMeasurer } from '../../core/measurer.js';
import type { Theme } from '../../core/theme.js';
import type { Classifier } from './ast.js';
import { stereoFace, stereotypeLabelsShown, wrapGuillemet } from './class-object-map-header.js';
import type { ClassifierGeo } from './layout.js';
import { headerFontSpec, type HeaderFontOverride } from './object-kind-style.js';

/** `LimitFinder.java:217`'s `1.5`. */
const LIMIT_FINDER_TEXT_DESCENT = 1.5;

function stereoTextInkTop(classifier: Classifier, theme: Theme, measurer: StringMeasurer): number | undefined {
  const [label] = stereotypeLabelsShown(classifier);
  if (label === undefined) return undefined;
  const face = stereoFace(theme, classifier.stereotypeFont);
  const spec = { family: face.family, size: face.size };
  const baseline = face.size - measurer.getDescent(spec, '');
  return baseline - measurer.measure(wrapGuillemet(label), spec).height + LIMIT_FINDER_TEXT_DESCENT;
}

/** The header rows as drawn, and the font their name was measured in. */
export interface HeaderText {
  readonly rows: ClassifierGeo['rows'];
  readonly nameFont: HeaderFontOverride;
}

function nameTextInkTop({ rows, nameFont }: HeaderText, theme: Theme, measurer: StringMeasurer): number | undefined {
  const row = rows.find((r) => r.stereotypeLabel !== true);
  if (row === undefined || row.text === '') return undefined;
  return row.y - measurer.measure(row.text, headerFontSpec(theme, nameFont)).height + LIMIT_FINDER_TEXT_DESCENT;
}

/** The header's topmost text ink relative to the box, as a `MeasuredClassifier` field. */
export function headerInkField(
  classifier: Classifier,
  theme: Theme,
  measurer: StringMeasurer,
  header: HeaderText,
): { headerInkTop?: number } {
  const tops = [stereoTextInkTop(classifier, theme, measurer), nameTextInkTop(header, theme, measurer)].filter(
    (top) => top !== undefined,
  );
  return tops.length === 0 ? {} : { headerInkTop: Math.min(...tops) };
}
