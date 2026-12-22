/**
 * The content a leaf's kind carries beyond its text lines, measured at layout: a `kind:'json'` leaf's grid
 * (`EntityImageJson#drawU` lays it out over the box's own width, `setTotalWidth(dimTotal.getWidth())`) and a
 * `kind:'transitionLabel'` leaf's text block (snl T4, `EntityImageTransitionLabel.java:76-79`). Split out of
 * `state-sizing.ts#buildStateGeoTextFields` (500-line cap, CCN).
 */
import type { FontSpec, StringMeasurer } from '../../core/measurer.js';
import { getStyle as getObjectStyle } from '../../core/svek/image/EntityImageObjectStyle.js';
import type { Theme } from '../../core/theme.js';
import type { State } from './ast.js';
import { mapLeafContent } from './renderer-map.js';
import { layoutJsonLeaf } from './state-json-layout.js';
import { measureJsonState } from './state-json-sizing.js';
import { shadowingOf, stateStyleBuilder } from './state-pseudo-style.js';
import type { StateGeoTextFields } from './state-sizing.js';
import { transitionLabelBlock } from './state-transition-label-node.js';

/** The json image's own shadow; the box drew none before csq T14, though its ink counted the diagram's. */
function jsonShadowing(state: State, theme: Theme): { shadowing?: number } {
  const { entity } = state;
  const read = entity && getObjectStyle('json', stateStyleBuilder(entity), entity.getStereotype());
  return read === undefined ? {} : shadowingOf({ theme, ...read }, 0);
}

/** The `jsonLayout` / `transitionLabel` / `mapContent` field for `state`'s kind, or nothing. */
export function leafContentFields(
  state: State,
  theme: Theme,
  measurer: StringMeasurer,
  font: FontSpec,
): Pick<StateGeoTextFields, 'jsonLayout' | 'transitionLabel' | 'mapContent'> {
  if (state.kind === 'map') return { mapContent: mapLeafContent(state, theme, measurer) };
  if (state.kind === 'transitionLabel') return { transitionLabel: transitionLabelBlock(state, theme, measurer) };
  if (state.kind !== 'json') return {};
  const dim = measureJsonState(state, theme, measurer);
  const layout = layoutJsonLeaf(state.display, state.jsonValue, dim.width, font, measurer);
  return { jsonLayout: { ...layout, ...jsonShadowing(state, theme) } };
}
