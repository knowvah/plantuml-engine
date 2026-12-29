/**
 * The `<g class="entity">` wrapper, with its comment, that class's string renderer puts around the leaves it still
 * draws itself (#303). Core draws the clusters and the lines with their own.
 *
 * `data-source-line` is not written: the SVG comparison strips every `data-*` attribute.
 */
import { group } from '../../core/svg.js';
import { escapeComment } from '../../core/svg-format.js';

/** Wraps a classifier or note's rendered body in the jar's `<g
 *  class="entity" data-qualified-name="..." id="...">` group, preceded by
 *  `<!--class NAME-->` when `withComment` (upstream: `EntityImageClass
 *  .java:142` always comments; `EntityImageNote.java` never does — see
 *  `core/svek/DecorateEntityImage.ts#decorateEntityDrawing`'s own
 *  `withComment` precedent for the identical description-side split). */
export function wrapEntity(
  name: string,
  uid: string,
  qualifiedName: string,
  withComment: boolean,
  inner: string,
): string {
  // SI-saea T3c/D8: `escapeComment` defangs `--` the way the jar's
  // `XmlWriter.comment` does, closing the `x--><script>...` breakout.
  const comment = withComment ? '<!--class ' + escapeComment(name) + '-->' : '';
  // SI-saea T3a/D2: raw -- `group()`'s `attrsFromRecord` now escapes.
  return comment + group(inner, { class: 'entity', 'data-qualified-name': qualifiedName, id: uid });
}
