/**
 * The merged styles an `object` leaf's image reads (csq D3), all on the diagram's builder
 * (`getSkinParam().getCurrentStyleBuilder()`). Stored on the classifier once per render and copied to its geometry, so
 * the sizer and the renderer read one answer.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageObject.java:122-141
 */
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import { getStyle, getStyleHeader } from '../../core/svek/image/EntityImageObjectStyle.js';
import type { Classifier } from './ast.js';
import { stereotypeOf } from './class-stereotype-style.js';
import { isObjectKind } from './object-kind-style.js';

/** Stores the {@link ObjectImageStyles} of every object classifier on the AST. */
export function annotateObjectStyles(classifiers: readonly Classifier[], builder: StyleBuilder): void {
  for (const classifier of classifiers) {
    if (!isObjectKind(classifier.kind)) continue;
    const stereotype = classifier.entity?.getStereotype() ?? stereotypeOf(classifier.stereotype);
    const style = getStyle(classifier.kind, builder, stereotype);
    const styleHeader = getStyleHeader(classifier.kind, builder, stereotype);
    if (style !== undefined && styleHeader !== undefined) classifier.objectStyles = { style, styleHeader };
  }
}
