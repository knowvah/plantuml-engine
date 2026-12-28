/**
 * One class leaf's draw: `renderClass`'s leaf loop body (`renderer.ts`),
 * moved here unchanged so the ELK drawing (cdd8 T3a, `renderer-elk.ts`)
 * draws each node through the SAME code the svek path does — upstream's ELK
 * maker reuses the very entity image svek draws (`MyElkDrawing.java:131-142`
 * prints `printEntityInternal(entity)`, i.e. `GeneralImageBuilder
 * .createEntityImageBlock`, as `GraphvizImageBuilder` does).
 *
 * Draw order and the leaf-kind dispatch are `svek/SvekResult.java:82-90`
 * (every node, hidden ones through `UHidden`) and `GeneralImageBuilder
 * #createEntityImageBlock`'s leaf-type switch; see the per-branch comments.
 */
import { renderStateLeaf, stateLeafDrawsNoGroup } from './class-state-leaf.js';
import type { ClassCoreLeaf, ClassifierGeo, ClassLeafGeo } from './class-geo-types.js';
import { isNoteGeo } from './class-geo-types.js';
import { renderOneNote, type NoteTips } from './renderer-note-dispatch.js';
import type { Theme } from '../../core/theme.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';
import { renderUSymbolIcon } from '../../core/usymbol-shapes.js';
import { renderDrawableToFragment } from '../../core/klimt/document-shell.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import { entityImageCommentKind, entityCommentName, hiddenEntityMarkup, wrapEntity } from './renderer-group.js';
import {
  renderAssocPoint,
  renderAssociationLeaf,
  renderLollipopCircle,
  renderLollipopLabel,
} from './renderer-assoc-lollipop.js';
import { renderClassifierBox } from './renderer-classifier-box.js';
import { renderClassUSymbolEntity, usesClassUSymbolEntity } from './renderer-usymbol-entity.js';
import { renderClassEntityPort, isClassEntityPort } from './renderer-entity-port.js';
import type { DrawableFragment } from '../../core/klimt/document-shell.js';

/** Descriptive elements (database/component/actor/usecase) draw their USymbol
 *  icon instead of the class box; usecase carries no usymbol (its kind is
 *  enough). Returns undefined when this classifier has no icon to draw (the
 *  normal box path below applies) or the icon renderer declines. Split out of
 *  renderClassifier purely to keep that function's own NLOC/CCN under cap. */
function tryRenderUSymbol(geo: ClassifierGeo, theme: Theme): string | undefined {
  const usymbol = geo.kind === 'usecase' ? 'usecase' : geo.usymbol;
  if (usymbol === undefined) return undefined;
  const display = geo.rows[0]?.text ?? geo.id;
  return renderUSymbolIcon(usymbol, { ...geo, display }, theme);
}

function renderClassifier(geo: ClassifierGeo, theme: Theme): string {
  if (geo.stateLeaf !== undefined) return renderStateLeaf(geo, geo.stateLeaf, theme);
  const icon = tryRenderUSymbol(geo, theme);
  if (icon !== undefined) return icon;
  return renderClassifierBox(geo, theme);
}

/** What one leaf's draw reads besides the leaf itself. */
export interface ClassLeafRenderContext {
  readonly theme: Theme;
  readonly tips: NoteTips;
  readonly measurer: StringMeasurer | undefined;
  readonly sprites: SpriteRegistry | undefined;
  /** What core draws around a protected leaf, right after it (`SvekResult.java:87-88`). */
  readonly around?: (leaf: ClassifierGeo) => DrawableFragment | undefined;
}

/** Where one leaf's draw writes: the body markup in draw order, and the klimt fragments whose defs and
 *  `ensureVisible` extents the document merges (SI14 T4). */
export interface ClassLeafSink {
  readonly children: string[];
  readonly fragments: DrawableFragment[];
}

/**
 * The lollipop's circle sits in a `<g class="entity">` with no comment; its label is drawn after `closeGroup()`, a plain
 * sibling (`EntityImageLollipopInterface.java:113-133`).
 */
function renderLollipopLeaf(classifier: ClassifierGeo, ctx: ClassLeafRenderContext, sink: ClassLeafSink): void {
  const lollipopUid = classifier.uid;
  const circle = renderLollipopCircle(classifier, ctx.theme);
  sink.children.push(wrapEntity(entityCommentName(classifier, 'class'), lollipopUid, classifier.id, false, circle));
  if (ctx.measurer === undefined) return;
  const label = renderLollipopLabel(classifier, ctx.theme, ctx.measurer, ctx.sprites);
  sink.fragments.push(label);
  sink.children.push(label.body);
}

/**
 * SI14 T4 (ADR-1/ADR-2)/cdd-T22 (E8, cacoma-43-poxu615): usecase/actor/
 * circle/component draw via the SAME faithful `EntityImageDescription
 * .drawU` path description uses, when a real `StringMeasurer` reached
 * this geo (absent only for hand-built test fixtures --
 * `class-geo-types.ts#ClassGeometry.measurer`). The fragment's `body`
 * carries EntityImageDescription's OWN `<!--entity NAME-->` wrap
 * (`renderer-usymbol-entity.ts`) -- push UNWRAPPED, never through
 * `wrapEntity` (wrong `<!--class NAME-->` comment). Returns false when the
 * leaf is not drawn this way.
 */
function tryRenderEntityFragment(classifier: ClassifierGeo, ctx: ClassLeafRenderContext, sink: ClassLeafSink): boolean {
  const port = isClassEntityPort(classifier); // cdd7-T2a: before DESCRIPTION, GeneralImageBuilder.java:122-127
  if (!(port || usesClassUSymbolEntity(classifier)) || ctx.measurer === undefined) return false;
  const entityUid = classifier.uid;
  const fragment = port
    ? renderClassEntityPort(classifier, ctx.theme, ctx.measurer, entityUid)
    : renderClassUSymbolEntity(classifier, ctx.theme, ctx.measurer, ctx.sprites, entityUid);
  sink.fragments.push(fragment);
  sink.children.push(fragment.body);
  return true;
}

/**
 * A leaf core draws: its image at the leaf's corner (`SvekResult.java:81-86`), in the document's number format. False
 * for any other leaf. A collapsed-empty package is one (`EntityImageEmptyPackage`), drawn UNWRAPPED: no
 * `<g class="entity">`, no id, no comment (jar `gatula-10-bifu561`).
 */
function tryRenderCoreLeaf(leaf: ClassifierGeo, ctx: ClassLeafRenderContext, sink: ClassLeafSink): boolean {
  if (leaf.coreLeaf === undefined) return false;
  if (ctx.measurer === undefined) return true;
  const { image, backcolor }: ClassCoreLeaf = leaf.coreLeaf;
  const drawU = (ug: UGraphic): void => image.drawU(ug.apply(new UTranslate(leaf.x, leaf.y)));
  // No room of its own: the document's size comes from the geometry, and the fragment only widens it.
  const options = { width: 0, height: 0, measurer: ctx.measurer, uid: `class-leaf-${leaf.uid}`, backcolor };
  const fragment = renderDrawableToFragment({ drawU }, options);
  sink.fragments.push(fragment);
  sink.children.push(fragment.body);
  return true;
}

/** One classifier leaf, `renderClass`'s classifier branch. */
function renderClassifierLeaf(classifier: ClassifierGeo, ctx: ClassLeafRenderContext, sink: ClassLeafSink): void {
  const theme = ctx.theme;
  if (classifier.hidden === true) {
    sink.children.push(hiddenEntityMarkup(classifier)); // ccb D2
    return;
  }
  if (classifier.stateLeaf !== undefined && stateLeafDrawsNoGroup(classifier.stateLeaf)) {
    sink.children.push(renderStateLeaf(classifier, classifier.stateLeaf, theme));
    return;
  }
  // G2 N8: an association-class-couple "point" entity draws unwrapped --
  // no `<g class="entity">`, no id, no comment -- see `renderAssocPoint`'s
  // own doc comment.
  if (classifier.kind === 'assoc-circle') {
    sink.children.push(renderAssocPoint(classifier, theme));
    return;
  }
  if (classifier.kind === 'association') {
    sink.children.push(renderAssociationLeaf(classifier, theme, classifier.uid)); // cdd-T34
    return;
  }
  if (tryRenderCoreLeaf(classifier, ctx, sink)) return;
  if (classifier.kind === 'lollipop') {
    renderLollipopLeaf(classifier, ctx, sink);
    return;
  }
  if (tryRenderEntityFragment(classifier, ctx, sink)) return;
  const uid = classifier.uid;
  // ccb D1: only an `EntityImageClass` leaf comments here (`GeneralImageBuilder.java:107-242`); an object, map, json or
  // state leaf draws the same wrapped body with no comment.
  const withComment = entityImageCommentKind(classifier) === 'class';
  const drawn = renderClassifier(classifier, theme);
  sink.children.push(wrapEntity(entityCommentName(classifier, 'class'), uid, classifier.id, withComment, drawn));
}

/** A protected leaf's surroundings are core's (`EntityImageProtected#drawUntranslated`), and never hidden with it. */
function drawAround(classifier: ClassifierGeo, ctx: ClassLeafRenderContext, sink: ClassLeafSink): void {
  const around = classifier.protectedBorder === undefined ? undefined : ctx.around?.(classifier);
  if (around === undefined) return;
  sink.fragments.push(around);
  sink.children.push(around.body);
}

/** Draws one leaf into `sink`, as `SvekResult#drawU`'s node loop does. */
export function renderClassLeaf(leaf: ClassLeafGeo, ctx: ClassLeafRenderContext, sink: ClassLeafSink): void {
  if (isNoteGeo(leaf)) {
    sink.children.push(renderOneNote(leaf, ctx.tips, ctx.theme));
    return;
  }
  renderClassifierLeaf(leaf, ctx, sink);
  drawAround(leaf, ctx, sink);
}
