/**
 * A `state` leaf in a class document (`allow_mixing`). `CommandCreateElementFull2.java:239-241` gives `LeafType.STATE`,
 * and `GeneralImageBuilder.java:130-143` returns the image the state engine draws, so this hands the leaf to that
 * engine's sizer and draw instead of keeping a second formula (D7).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/GeneralImageBuilder.java:130-143
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageState.java:84-125
 */
import type { StringMeasurer } from '../../core/measurer.js';
import { getStyleName } from '../../core/svek/diagram-type-style-name.js';
import { getStyle as getState2Style } from '../../core/svek/image/EntityImageState2Style.js';
import { getStyleState } from '../../core/svek/image/EntityImageStateCommon.js';
import { withDeferredFormat } from '../../core/svg-format.js';
import type { Theme } from '../../core/theme.js';
import { scaleActivityBody } from '../../core/TextBlockExporter.js';
import { isSdlReceive } from '../state/sdl-receive.js';
import { stateShadowFilterUrl } from '../state/state-shadow.js';
import { renderNormal, renderSdlReceive } from '../state/renderer-box.js';
import type { State } from '../state/ast.js';
import type { StateNodeGeo } from '../state/state-geo-types.js';
import { buildStateGeoTextFields, measureState, type StateGeoTextFields } from '../state/state-sizing.js';
import type { Classifier } from './ast.js';
import { splitStereotypeLabels } from './class-stereotype.js';
import type { ScaledTheme } from './class-scale-geo.js';
import { classShadowFilterUrl } from './class-shadow.js';
import { diagramBuilderOf } from './class-style-builders.js';
import { formatMemberText, type MeasuredClassifier } from './class-layout-helpers.js';
import type { ClassifierGeo } from './layout.js';

function stateOf(classifier: Classifier): State {
  const description = classifier.members.map((member) => formatMemberText(member, true));
  const [stereotype] = classifier.stereotype === undefined ? [] : splitStereotypeLabels(classifier.stereotype);
  return {
    id: classifier.id,
    display: classifier.display,
    kind: 'normal',
    children: [],
    concurrentRegions: [],
    transitions: [],
    ...(description.length > 0 ? { description } : {}),
    ...(stereotype !== undefined ? { stereotype } : {}),
    ...(classifier.color !== undefined ? { color: classifier.color } : {}),
    // The state engine reads the leaf's styles off its entity (`state-box-style.ts#boxStyleOf`), as upstream's image does.
    ...(classifier.entity !== undefined ? { entity: classifier.entity } : {}),
  };
}

/**
 * The theme the state reader styles this leaf from: under a caller theme (D4) the corner stays the document's own
 * merged one, not the theme's `stateRoundCorner`.
 */
function leafTheme(classifier: Classifier, theme: Theme): Theme {
  const { stateRoundCorner } = classifier;
  if (stateRoundCorner === undefined) return theme;
  return { ...theme, colors: { ...theme.colors, graph: { ...theme.colors.graph, stateRoundCorner } } };
}

/** `EntityImageState#calculateDimensionSlow` through the state sizer. Its `ULine.hline(width)` reaches `x + w`
 *  (`EntityImageState.java:162`, `LimitFinder.java:179-182`); the rect stops at `y + h - 1`. */
export function measureStateLeaf(classifier: Classifier, theme: Theme, measurer: StringMeasurer): MeasuredClassifier {
  const state = stateOf(classifier);
  const own = leafTheme(classifier, theme);
  const measured = measureState(state, false, own, measurer, 'TB');
  const stateLeaf = buildStateGeoTextFields(state, own, measurer);
  return {
    width: measured.width,
    height: measured.height,
    rows: [],
    dividerYs: [],
    // `EntityImageState2` draws a frame and no `ULine` (`EntityImageState2.java:97-105`).
    bodyInkWidth: stateLeafDrawsNoGroup(stateLeaf) ? 0 : measured.width,
    bodyInkHeight: 0,
    stateLeaf,
  };
}

/** `EntityImageState2` opens no group (`EntityImageState2.java:88-105`), so its shapes sit in the document's. */
export function stateLeafDrawsNoGroup(fields: StateGeoTextFields): boolean {
  return isSdlReceive(fields);
}

/**
 * The state engine's draw of a leaf this engine laid out. It reads a document that scales once at export
 * (`withDeferredFormat`), so a class document's scale goes through that same pass, on this one fragment. Its style is
 * `EntityImageStateCommon`'s (`STYLE`), never the class diagram's.
 */
export function renderStateLeaf(geo: ClassifierGeo, fields: StateGeoTextFields, theme: ScaledTheme): string {
  const k = theme.scaleK;
  const unscaled: Theme = { ...theme, fontSize: theme.fontSize / k };
  const node: StateNodeGeo = {
    id: geo.id,
    kind: 'normal',
    display: fields.headerLines?.map((line) => line.text).join('\n') ?? geo.id,
    x: geo.x / k,
    y: geo.y / k,
    width: geo.width / k,
    height: geo.height / k,
    children: [],
    ...fields,
    ...(geo.shadowing !== undefined ? { shadowing: geo.shadowing / k } : {}),
  };
  const draw = (): string =>
    stateLeafDrawsNoGroup(fields) ? renderSdlReceive(node, unscaled) : renderNormal(node, unscaled);
  const body = k === 1 ? draw() : scaleActivityBody(withDeferredFormat(true, draw), k);
  return body.replaceAll(stateShadowFilterUrl(), classShadowFilterUrl());
}

/**
 * The shadow `getShape` sets (`EntityImageStateCommon.java:131-135`), and the corner {@link leafTheme} keeps, from the
 * leaf's own merged style. Every other value of the box is `state-box-style.ts#boxStyleOf`'s.
 */
export function annotateStateLeafStyles(classifiers: readonly Classifier[]): void {
  for (const classifier of classifiers) {
    const builder = classifier.kind === 'state' ? diagramBuilderOf(classifier) : undefined;
    const { entity } = classifier;
    if (builder === undefined || entity === undefined) continue;
    const style = isSdlReceive(classifier)
      ? getState2Style(builder, getStyleName(entity.getDiagramType()))?.style
      : getStyleState(entity.getStereotype(), builder);
    if (style === undefined) continue;
    classifier.stateShadowing = style.getShadowing();
    classifier.stateRoundCorner = style.value('RoundCorner').asDouble();
  }
}
