/**
 * snl T4 (#235), ssq T9 (#292): the font and link look of a `stateDiagramEdgeLabelStyle node` label leaf, read off the
 * arrow style merged over the leaf's own skin param with the leaf's stereotype
 * (`EntityImageTransitionLabel.java:65-70`). A transition's line, head and edge label read the link's own merged style
 * in core (`svek/svek-result-edges.ts#edgeInputsOf`).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageTransitionLabel.java
 */
import type { Entity } from '../../core/abel/Entity.js';
import { resolveArrowLabelFont, type ArrowLabelFont } from '../../core/arrow-label-font.js';
import { HColorSet } from '../../core/klimt/color/HColorSet.js';
import { BOLD_CSS_WEIGHT } from '../../core/klimt/font/FontConfigurationBridge.js';
import { noGradient } from '../../core/paint.js';
import { transitionLabelStyleQuery } from '../../core/svek/image/EntityImageTransitionLabel.js';
import type { Style } from '../../core/style/Style.js';
import type { CreoleHyperlinkStyle } from '../../core/svek/image/creole-text-lines.js';
import type { Theme } from '../../core/theme.js';
import type { State } from './ast.js';
import { STATE_ARROW_BUCKET, stateBucketColor } from './state-bucket-colors.js';
import { familyOf, hyperlinkOf } from './state-box-style.js';
import { hcolorToPaint } from './state-colors.js';
import { stateHyperlinkStyle } from './state-creole-opts.js';
import { stateStyleBuilder } from './state-pseudo-style.js';

/** The label colour of a hand-built geometry with no font: the `arrow` bucket's, else the theme's arrow label's. */
export function legacyLabelColor(theme: Theme): string {
  return stateBucketColor(theme, STATE_ARROW_BUCKET, 'font') ?? resolveArrowLabelFont(theme).color;
}

/** The one style the label's font and link come from (`EntityImageTransitionLabel.java:67-69`). */
function transitionLabelStyle(entity: Entity): Style {
  const style = stateStyleBuilder(entity).getMergedStyle(transitionLabelStyleQuery(entity.getStereotype()));
  if (style === undefined) throw new Error('NullPointerException: no arrow style merged');
  return style;
}

/** The leaf's label font; a leaf with no entity (a hand-built tree) keeps the theme's answer. */
export function transitionLabelFont(state: Pick<State, 'entity'>, theme: Theme): ArrowLabelFont {
  const { entity } = state;
  if (entity === undefined) return { ...resolveArrowLabelFont(theme), color: legacyLabelColor(theme) };
  const style = transitionLabelStyle(entity);
  const font = style.getUFont();
  const face = font.getFontFace();
  return {
    family: familyOf(style, theme),
    size: font.getSize(),
    ...(face.cssWeight >= BOLD_CSS_WEIGHT ? { weight: 'bold' as const } : {}),
    ...(face.italic ? { style: 'italic' as const } : {}),
    // Code review: hcolorToPaint returns undefined for scheme and automatic colours, and `!` passes it through
    // unpainted. Revisit if these must draw as the jar does.
    color: noGradient(hcolorToPaint(style.value('FontColor').asColor(HColorSet.instance()))!),
  };
}

/** The look of a `[[url]]` in the label; a leaf with no entity keeps the theme's answer. */
export function transitionLabelHyperlink(state: Pick<State, 'entity'>, theme: Theme): CreoleHyperlinkStyle {
  return state.entity === undefined ? stateHyperlinkStyle(theme) : hyperlinkOf(transitionLabelStyle(state.entity));
}
