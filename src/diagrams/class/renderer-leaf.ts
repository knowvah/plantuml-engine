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
import type { ClassCoreLeaf, ClassifierGeo, ClassLeafGeo } from './class-geo-types.js';
import { isNoteGeo } from './class-geo-types.js';
import { renderOneNote, type NoteTips } from './renderer-note-dispatch.js';
import type { Theme } from '../../core/theme.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';
import { renderDrawableToFragment } from '../../core/klimt/document-shell.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UGraphicHidden } from '../../core/klimt/drawing/UGraphicHidden.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import { entityImageCommentKind, entityCommentName, hiddenEntityMarkup, wrapEntity } from './renderer-group.js';
import {
  renderAssocPoint,
  renderAssociationDiamond,
  renderLollipopCircle,
  renderLollipopLabel,
} from './renderer-assoc-lollipop.js';
import { renderClassifierBox } from './renderer-classifier-box.js';
import type { DrawableFragment } from '../../core/klimt/document-shell.js';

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
 * A leaf core draws: its image at the leaf's corner (`SvekResult.java:81-86`), in the document's number format. False
 * for any other leaf. A collapsed-empty package is one (`EntityImageEmptyPackage`), drawn UNWRAPPED: no
 * `<g class="entity">`, no id, no comment (jar `gatula-10-bifu561`).
 */
function tryRenderCoreLeaf(leaf: ClassifierGeo, ctx: ClassLeafRenderContext, sink: ClassLeafSink): boolean {
  if (leaf.coreLeaf === undefined) return false;
  if (ctx.measurer === undefined) return true;
  const { image, backcolor }: ClassCoreLeaf = leaf.coreLeaf;
  // `node.isHidden() ? ug.apply(UHidden.HIDDEN) : ug` (`SvekResult.java:84`): a hidden image leaves its comment.
  const drawU = (ug: UGraphic): void => {
    const target = leaf.hidden === true ? new UGraphicHidden(ug) : ug;
    image.drawU(target.apply(new UTranslate(leaf.x, leaf.y)));
  };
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
  if (tryRenderCoreLeaf(classifier, ctx, sink)) return;
  if (classifier.hidden === true) {
    sink.children.push(hiddenEntityMarkup(classifier)); // ccb D2
    return;
  }
  // G2 N8: an association-class-couple "point" entity draws unwrapped --
  // no `<g class="entity">`, no id, no comment -- see `renderAssocPoint`'s
  // own doc comment.
  if (classifier.kind === 'assoc-circle') {
    sink.children.push(renderAssocPoint(classifier, theme));
    return;
  }
  // `<> X`: `EntityImageAssociation#drawU` opens no group and writes no comment (`EntityImageAssociation.java:75-92`).
  if (classifier.kind === 'association') {
    sink.children.push(renderAssociationDiamond(classifier, theme));
    return;
  }
  if (classifier.kind === 'lollipop') {
    renderLollipopLeaf(classifier, ctx, sink);
    return;
  }
  const uid = classifier.uid;
  // ccb D1: only an `EntityImageClass` leaf comments here (`EntityImageClass.java:142`); an object draws the same
  // wrapped body with no comment (`EntityImageObject.java:165-221`).
  const withComment = entityImageCommentKind(classifier) === 'class';
  const drawn = renderClassifierBox(classifier, theme);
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
