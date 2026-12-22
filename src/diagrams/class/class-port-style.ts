/**
 * The merged style a class diagram's port leaf reads (csq T10): `AbstractEntityImageBorder#getStyle`, `PORT` with the
 * diagram's name and the stereotype, on the diagram's builder.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/AbstractEntityImageBorder.java:61-64
 */
import { KEYWORD_TO_SYMBOL } from '../../core/descriptive-keywords.js';
import { textFont } from '../../core/decoration/symbol/usymbol-resolve.js';
import type { FontConfiguration } from '../../core/klimt/shape/UText.js';
import { callerFont } from '../../core/style-caller-tier.js';
import { styleFont } from '../../core/style/style-reads.js';
import { getStyle } from '../../core/svek/image/EntityImagePortStyle.js';
import type { Theme } from '../../core/theme.js';
import type { Classifier } from './ast.js';
import { CLASS_STYLE_NAME, diagramBuilderOf } from './class-style-builders.js';

/** `SName.port`: the theme's bucket for a port. */
export const PORT_SNAME = 'port';

/** Stores each port leaf's merged style; a hand-built classifier has no entity and none. */
export function annotatePortStyles(classifiers: readonly Classifier[]): void {
  for (const classifier of classifiers) {
    if (classifier.usymbol === undefined || KEYWORD_TO_SYMBOL.get(classifier.usymbol) !== PORT_SNAME) continue;
    const builder = diagramBuilderOf(classifier);
    if (builder === undefined) continue;
    const style = getStyle(builder, CLASS_STYLE_NAME, classifier.entity?.getStereotype());
    if (style !== undefined) classifier.portStyle = style;
  }
}

/** `FontConfiguration.create(getSkinParam(), getStyle())`: the label's font (`AbstractEntityImageBorder.java:78-82`). */
export function portFont(leaf: Pick<Classifier, 'portStyle'>, theme: Theme): FontConfiguration {
  const legacy = textFont(theme, PORT_SNAME);
  const { portStyle } = leaf;
  return portStyle === undefined ? legacy : callerFont({ theme, ...portStyle }, legacy, styleFont(portStyle.style));
}
