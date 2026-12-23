/**
 * The `<g class="entity">` and `<g class="cluster">` wrappers, with their comments, that class's string renderer puts
 * around the leaves and clusters it still draws itself (#302, #303). Core draws the lines with their own.
 *
 * `data-source-line` is not written: the SVG comparison strips every `data-*` attribute.
 */
import { group, linkWrap } from '../../core/svg.js';
import type { UrlInfo } from './class-url.js';
import { escapeComment } from '../../core/svg-format.js';
import { isClassEntityPort } from './renderer-entity-port.js';
import { LIKE_CLASS_KINDS } from './class-like-kinds.js';
import type { ClassifierGeo } from './class-geo-types.js';

/** Leaf (unqualified) portion of a dotted `Classifier.id`/`Relationship
 *  .from`/`.to`: a fixed `.` split, not the diagram's real separator. ccb
 *  D3: no entity comment reads it any more -- those print the quark name
 *  stamped at creation (`Classifier.quarkName`, {@link entityCommentName}).
 *  Still the fallback for a hand-built geo with no quark name, and a
 *  port's name (`renderer-entity-port.ts`). */
export function leafPortion(id: string): string {
  const idx = id.lastIndexOf('.');
  return idx === -1 ? id : id.slice(idx + 1);
}

/** USymbol leaves `GeneralImageBuilder` draws as `EntityImageDescription` (`CIRCLE`, `DESCRIPTION`, `USECASE`). */
const DESCRIPTION_KINDS: ReadonlySet<ClassifierGeo['kind']> = new Set<ClassifierGeo['kind']>([
  'circle',
  'descriptive',
  'usecase',
]);

/**
 * ccb D1: the comment the upstream entity image of a leaf writes. `GeneralImageBuilder#createEntityImageBlockInternal`
 * picks the image per leaf type, and only two images write a `UComment`: `EntityImageClass#drawU` (`"class " +
 * getName()`, `EntityImageClass.java:142`) for every `isLikeClass` leaf (`GeneralImageBuilder.java:110-116`), and
 * `EntityImageDescription#drawU` (`"entity " + …`, `EntityImageDescription.java:295`) for `CIRCLE`, `DESCRIPTION` and
 * `USECASE` (`:154-174`). A port is `EntityImagePort` (`:122-127`), checked before them. `OBJECT`, `MAP`, `JSON`
 * (`:180-187`), `STATE` (`:131-145`), the lollipop (`:151-152`), the association point (`:195-196`), the association
 * (`:205-206`) and a USymbol-less `EMPTY_PACKAGE` (`:201-204`) draw images that write none.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/GeneralImageBuilder.java:107-242
 */
export function entityImageCommentKind(
  classifier: Pick<ClassifierGeo, 'kind' | 'usymbol' | 'folderTab'>,
): 'class' | 'entity' | undefined {
  if (classifier.folderTab !== undefined) return undefined;
  if (LIKE_CLASS_KINDS.has(classifier.kind)) return 'class';
  if (!DESCRIPTION_KINDS.has(classifier.kind) || isClassEntityPort(classifier)) return undefined;
  return 'entity';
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
  classifier: Pick<ClassifierGeo, 'id' | 'kind' | 'usymbol' | 'folderTab' | 'quarkName'>,
): string {
  const kind = entityImageCommentKind(classifier);
  if (kind === undefined) return '';
  // `EntityImageClass.java:142` and `EntityImageDescription.java:295`; the names are the ones the visible draws write.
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

/** Wraps a namespace's rendered body in the jar's `<g class="cluster"
 *  data-qualified-name="..." id="...">` group, preceded by `<!--cluster
 *  NAME-->` (upstream `Cluster#drawU`, `svek/Cluster.java` — same
 *  synthetic-`##`-name comment skip `core/svek/Cluster.ts#drawU` already
 *  ports, reproduced here for the class-local plain-string path).
 *
 *  cdd-T12 (diagnosis A2b E4): a `package X [[url]] {` header's own url is
 *  opened INSIDE the cluster group and BEFORE the decoration --
 *  `svek/Cluster.java:337-341` (`ug.startGroup(uGroup); final Url url =
 *  group.getUrl99(); if (url != null) ug.startUrl(url);`), closed in the
 *  `finally` at `:379-382` (`if (url != null) ug.closeUrl();
 *  ug.closeGroup();`). So the jar's cluster has exactly ONE child, an
 *  `<a>`, holding the outline/line/title — not the three bare children this
 *  port emitted. Reuses `core/svg.ts#linkWrap`, the same `<a>`-emitter the
 *  classifier path already goes through (`renderer-url.ts
 *  #wrapClassifierBody`). */
export function wrapCluster(name: string, uid: string, qualifiedName: string, inner: string, url?: UrlInfo): string {
  // SI-saea T3c/D8: `escapeComment` defangs `--`, see {@link wrapEntity}.
  const comment = name.startsWith('##') ? '' : '<!--cluster ' + escapeComment(name) + '-->';
  const body = url !== undefined ? linkWrap(inner, url) : inner;
  // SI-saea T3a/D2: raw -- `group()`'s `attrsFromRecord` now escapes.
  return comment + group(body, { class: 'cluster', 'data-qualified-name': qualifiedName, id: uid });
}
