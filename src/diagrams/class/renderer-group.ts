/**
 * The `<g class="entity">` wrapper, with its comment, that class's string renderer puts around the leaves it still
 * draws itself (#303). Core draws the clusters and the lines with their own.
 *
 * `data-source-line` is not written: the SVG comparison strips every `data-*` attribute.
 */
import { group } from '../../core/svg.js';
import { escapeComment } from '../../core/svg-format.js';
import { LIKE_CLASS_KINDS } from './class-like-kinds.js';
import type { ClassifierGeo } from './class-geo-types.js';

/** Leaf (unqualified) portion of a dotted `Classifier.id`/`Relationship
 *  .from`/`.to`: a fixed `.` split, not the diagram's real separator. ccb
 *  D3: no entity comment reads it any more -- those print the quark name
 *  stamped at creation (`Classifier.quarkName`, {@link entityCommentName}).
 *  Still the fallback for a hand-built geo with no quark name. */
export function leafPortion(id: string): string {
  const idx = id.lastIndexOf('.');
  return idx === -1 ? id : id.slice(idx + 1);
}

/** USymbol leaves `GeneralImageBuilder` draws as `EntityImageDescription` (`CIRCLE`, `DESCRIPTION`, `USECASE`). */
/**
 * ccb D1: the comment a leaf class draws itself writes: `EntityImageClass#drawU`'s `"class " + getName()`
 * (`EntityImageClass.java:142`) for every `isLikeClass` leaf. An object, a lollipop, an association and its point write
 * none (`EntityImageObject.java:165-221`, `EntityImageLollipopInterface.java:93-129`,
 * `EntityImageAssociation.java:75-92`, `EntityImageAssociationPoint.java:76-88`); core writes its own images'.
 */
export function entityImageCommentKind(classifier: Pick<ClassifierGeo, 'kind' | 'coreLeaf'>): 'class' | undefined {
  if (classifier.coreLeaf !== undefined) return undefined;
  return LIKE_CLASS_KINDS.has(classifier.kind) ? 'class' : undefined;
}

/**
 * ccb D3: the name an entity comment prints, `Entity#getName()` (`EntityImageClass.java:142`,
 * `EntityImageDescription.java:295`, `abel/Entity.java:686-688`): the quark name stamped at creation. A hand-built geo
 * without one falls back to the id the visible draws read before ccb.
 */
export function entityCommentName(
  classifier: Pick<ClassifierGeo, 'id' | 'quarkName'>,
  kind: 'class' | 'entity',
): string {
  if (classifier.quarkName !== undefined) return classifier.quarkName;
  return kind === 'class' ? leafPortion(classifier.id) : classifier.id;
}

/**
 * ccb D2: what a hidden leaf writes. `SvekResult#drawU` draws every node, a hidden one through `UHidden`
 * (`SvekResult.java:82-90`); `AbstractUGraphic#draw` writes a `UComment` before it checks the hidden flag
 * (`AbstractUGraphic.java:199-202`, the check at `:217`), every shape is suppressed, and the empty group is dropped
 * (`SvgGraphics.java:1190-1195`). So a hidden leaf leaves exactly the comment its image writes
 * ({@link entityImageCommentKind}), or nothing.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/drawing/AbstractUGraphic.java:199-217
 */
export function hiddenEntityMarkup(
  classifier: Pick<ClassifierGeo, 'id' | 'kind' | 'usymbol' | 'coreLeaf' | 'quarkName'>,
): string {
  const kind = entityImageCommentKind(classifier);
  if (kind === undefined) return '';
  // `EntityImageClass.java:142`; the name is the one the visible draw writes.
  return '<!--' + kind + ' ' + escapeComment(entityCommentName(classifier, kind)) + '-->';
}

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
