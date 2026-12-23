/**
 * Ink-extent accumulation (InkBox + per-shape ink adders + buildInkBox) for
 * class-diagram document sizing. Split out of `layout-ink-extent.ts` (line
 * cap). Shared margin/ink constants are exported here (single owner).
 */

import type { ClassifierGeo, NamespaceGeo } from './class-geo-types.js';
import type { NoteGeo } from './note-layout-types.js';
import { addNoteInk } from './class-ink-note.js';
import { addNamespaceInk, addEmptyPackageInk } from './class-ink-namespace.js';
import { ROW_TEXT_LEFT_MARGIN } from './class-member-rows.js';
import { VISIBILITY_ICON_SIZE } from './class-visibility-icon.js';
import type { InkBox } from './class-ink-shapes.js';
import {
  newInkBox,
  addPoint,
  addRectInk,
  HACK_X_FOR_POLYGON,
  addRectInkEmptyShownBody,
  addEllipseInk,
  addDiamondInk,
  addClassicRectInk,
  addJsonBodyInk,
} from './class-ink-shapes.js';
import { protectedInnerBox } from './class-protected-box.js';
export type { InkBox } from './class-ink-shapes.js';

/** A leaf's {@link ClassifierGeo.symbolInk}, the ink of what `LimitFinder` walked at layout. */
function addSymbolInk(box: InkBox, c: ClassifierGeo): void {
  // A leaf whose ink pass drew nothing reports `LimitFinder`'s untouched
  // `±MAX_VALUE` sentinel, minX > maxX; upstream it adds nothing to the one
  // shared `SvekResult` walk (`svek/SvekResult.java:130-135`). (cdd6 T3b's
  // `{{ }}`-only label was this case only through the oracle's old
  // `matchesProperty("SVG") = false`; the embed now draws in the ink pass.)
  if (c.symbolInk === undefined || c.symbolInk.minX > c.symbolInk.maxX) return;
  addPoint(box, c.x + c.symbolInk.minX, c.y + c.symbolInk.minY);
  addPoint(box, c.x + c.symbolInk.maxX, c.y + c.symbolInk.maxY);
}

/** One classifier's own ink contribution — split out of `buildInkBox` (G2
 *  N35) to keep that function's own complexity under the repo's CCN cap. */
/**
 * The classifier's own bordered-rect ink, which is one of THREE rules for
 * `kind: 'object'` and one for everything else. Split out of {@link
 * addClassifierInk} solely to keep that function under the repo's CCN cap
 * (B5/M6 added the third object arm); no behavior change.
 *
 * Rule selection, all three jar-verified — see each helper's own doc
 * comment, and `addRectInkEmptyShownBody`'s for the control set that
 * distinguishes the two empty-body states from each other.
 */
function addClassifierBoxInk(box: InkBox, c: ClassifierGeo): void {
  // `LimitFinder#drawUPath` (`LimitFinder.java:164-167`) on the header split's `UPath`, no inset; its bottom is the title.
  if (c.headerPathInk === true) addPoint(box, c.x + c.width, c.y);
  if (c.headerInkTop !== undefined) addPoint(box, c.x, c.y + c.headerInkTop);
  // T2b (json-canvas-width-1px): `kind: 'json'` dispatches per body shape
  // -- see `addJsonBodyInk`'s own doc comment.
  if (c.kind === 'json') {
    addJsonBodyInk(box, c);
    return;
  }
  // B5/M6: `kind: 'object'` whose field list is empty but still SHOWN --
  // upstream's `TextBlockEmpty(10, 16)` placeholder branch.
  if (c.kind === 'object' && c.emptyFieldPlaceholder === true) {
    // `LimitFinder.java:186-187`: `x + w - 1 + getDeltaShadow() * 2`.
    const shadow = 2 * (c.shadowing ?? 0);
    addRectInkEmptyShownBody(box, c.x, c.y, c.width + shadow, c.height + shadow);
    return;
  }
  // B35/M40: the THIRD state -- G3/O2's separate `addRectInkEmptyBody` rule
  // for a `kind: 'object'` whose body is entirely suppressed (`showFields ==
  // false`, `dividerYs: []`) is GONE, because it is now a strict special
  // case of {@link addRectInk}: upstream hands that state a genuinely
  // zero-size `TextBlockUtils.empty(0, 0)` body
  // (`BodierLikeClassOrObject.java:225-229`), which draws no
  // `TextBlockMarged`/`UEmpty` at all, so `bodyInkWidth` is 0 and the
  // general rule yields exactly the `(x+w-1, y+h)` corner that rule
  // hard-coded. Verified empirically, not assumed: deleting it leaves the
  // object census's zero-diff SET byte-identical (35, `kexica-21-gega428`
  // and `janoma-30-dovo501` -- its own two jar-verified fixtures --
  // included). The empty-but-SHOWN arm above does NOT collapse (its max-Y
  // is `y+h-1`, not `y+h`); disabling IT drops the census 35 -> 29.
  addRectInk(box, c);
}

/**
 * G9/T12: a member row's PROTECTED (`#`) or PACKAGE (`~`) visibility icon is
 * a `UPolygon` upstream — `VisibilityModifier#drawDiamond`/`drawTriangle`
 * (`skin/VisibilityModifier.java:192-210`) — so `LimitFinder#drawUPolygon`
 * pads its ink by `HACK_X_FOR_POLYGON` on BOTH sides, exactly as this file
 * already does for a `strictuml` namespace outline. PUBLIC (`+`) draws a
 * `UEllipse` and PRIVATE (`-`) a `URectangle`, neither of which is padded.
 *
 * The icon sits INSIDE its classifier, so only that 10px left pad can escape
 * the box's own `x - 1` corner — and it does, by `ROW_TEXT_LEFT_MARGIN + 1 -
 * 10 - (-1)` = 2px. That is the whole of the uniform +2px x-offset four
 * cached fixtures carried against jar (`dejuse-14-pule208`, whose every
 * shape sat exactly 2px left of jar's; `picija-82-jebu272`;
 * `nukera-08-dige359` and `sorisi-53-xebi982` object-side).
 *
 * Geometry mirrors the renderer exactly: `renderer-classifier-rows.ts
 * #renderRow` draws the icon at `geo.x + ROW_TEXT_LEFT_MARGIN`, and both
 * polygon helpers span `[originX + 1, originX + 1 + (size - 2)]`.
 */
function hasPolygonIcon(rows: ClassifierGeo['rows']): boolean {
  return rows.some((r) => r.visibilityIcon === '#' || r.visibilityIcon === '~');
}

function addVisibilityIconInk(box: InkBox, c: ClassifierGeo, iconSize: number): void {
  // `enhancedBody` carries its own rows and is drawn INSTEAD OF `rows` for a
  // `BodyEnhanced` classifier (`class-body-enhanced-layout.ts`), so both
  // lists have to be scanned or a `{method} # …` member's icon is invisible
  // to this walk -- `filoxo-23-fafi328`'s `Doer` has exactly one entry in
  // `rows` (its header) and both its icon-bearing members in `enhancedBody`.
  const enhanced = (c.enhancedBody?.parts ?? []).some((p) => p.kind === 'rows' && hasPolygonIcon(p.rows));
  if (!hasPolygonIcon(c.rows) && !enhanced) return;
  const left = c.x + ROW_TEXT_LEFT_MARGIN + 1;
  const right = left + (iconSize - 2);
  // y is unpadded and always inside the box, so only the x extremes matter;
  // the box's own rule already supplies a dominating y for every row.
  addPoint(box, left - HACK_X_FOR_POLYGON, c.y);
  addPoint(box, right + HACK_X_FOR_POLYGON, c.y);
}

/** The ink of a leaf that is no classifier box: an ellipse, a diamond or a
 *  USymbol's own shapes. `false` leaves the box rule to the caller. */
function addShapeLeafInk(box: InkBox, c: ClassifierGeo): boolean {
  // A `usecase` leaf is drawn as a real `<ellipse>`, never as a classifier
  // box -- see `addEllipseInk`'s own doc comment for the jar evidence.
  // cdd2-T17 (R-1, `jixamu-89-ribo225`): an association point is the SAME
  // bare ellipse -- `EntityImageAssociationPoint#drawU` draws only
  // `UEllipse.build(SIZE, SIZE)` (`svek/image/EntityImageAssociationPoint
  // .java:77-81`), no header/body composition and no `URectangle`.
  if (c.kind === 'usecase' || c.kind === 'assoc-circle') {
    addEllipseInk(box, c.x, c.y, c.width, c.height);
    return true;
  }
  // A lollipop is its `UEllipse`, shadow included, and the label under it (`EntityImageLollipopInterface.java:94-133`).
  if (c.kind === 'lollipop') {
    const shadow = 2 * (c.shadowing ?? 0);
    addEllipseInk(box, c.x, c.y, c.width + shadow, c.height + shadow);
    addSymbolInk(box, c);
    return true;
  }
  // `<> X` and `diamond X` are one `UPolygon` (`EntityImageAssociation.java:75-88`, `EntityImageBranch.java:70-96`).
  if (c.kind === 'association') {
    addDiamondInk(box, c);
    return true;
  }
  // A leaf DRAWN as a USymbol contributes the ink of its own shapes, not a
  // box rule. Upstream has one ink concept — walk what was drawn — and jar's
  // extent for an actor is the union of its `UEllipse` head, `UPath` body
  // and label `UText`. `addRectInk`'s `(x - 1, y - 1)` corner sits 1.5 above
  // the drawn head's real top of `y + 0.5`, which moved every shape in
  // `cacoma-43-poxu615` by that much (`.agent-notes/class-ink-shared-offset
  // -groups.md` item (b)).
  //
  // Placed AFTER the three branches above on purpose: `usecase` and
  // `lollipop` already dispatch away from the box rule with jar-verified
  // rules of their own, and this mission leaves their output byte-identical
  // (decision D2). Only leaves that would otherwise have fallen through to
  // the box rule reach here, so the change is additive by construction.
  //
  // The extent is measured at layout time, where the drawable and its
  // font/sprite context already exist — SI14's "share the measurement
  // OBJECT" shape. See `ClassifierGeo.symbolInk`.
  if (c.symbolInk !== undefined) {
    addSymbolInk(box, c);
    return true;
  }
  return false;
}

function addClassifierInk(box: InkBox, outerC: ClassifierGeo, iconSize: number): void {
  // cdd-B10FU (`pijiju-95-xexi872`): a protected classifier's own ink
  // walk must match what `renderer-classifier-box.ts#renderClassifierBox`
  // actually draws -- the INNER box, not the OUTER/DOT-node box `c.x`/
  // `c.y`/`c.width`/`c.height` are (`ClassifierGeo.protectedBorder`'s own
  // doc comment). Every ink rule below reads `c`, never `outerC`
  // directly, so one substitution here covers all of them.
  const border = outerC.protectedBorder;
  const c: ClassifierGeo = border !== undefined ? { ...outerC, ...protectedInnerBox(outerC, border) } : outerC;
  if (c.folderTab !== undefined) {
    addEmptyPackageInk(box, c, c.folderTab);
    return;
  }
  if (addShapeLeafInk(box, c)) return;
  addClassifierBoxInk(box, c);
  addVisibilityIconInk(box, c, iconSize);
  // G2 N32: `class Foo<T>`'s generic type-parameter tag box is drawn
  // OUTSIDE the classifier's own rect (above-right, `class-stereotype.ts
  // #buildGenericTagGeo`'s doc comment) via a plain stroked `URectangle`
  // (`TextBlockGeneric.java#drawU`) -- the SAME ink rule as the
  // classifier's own box, contributing its OWN min/max corner
  // independently. Jar-verified `caboco-62-jula911`: the tag's 3px
  // top/right overhang is exactly what shifts the whole diagram's ink
  // origin (`SvekResult#moveDelta`) and widens the canvas
  // (`applyClassDocumentMargin`) by 3px each.
  if (c.genericTag !== undefined) {
    const tag = c.genericTag;
    addClassicRectInk(box, c.x + tag.rectX, c.y + tag.rectY, tag.rectWidth, tag.rectHeight);
    // Its text is a `UText` of its own: past 15 pt it reaches above the box (`LimitFinder.java:215-223`).
    for (const line of tag.lines) {
      addTextInk(box, { x: c.x + line.x, y: c.y + line.y, width: line.width }, tag.fontSize);
    }
  }
}

/**
 * `LimitFinder#drawText` records a `UText` from the baseline it is drawn at: `[y - (height - 1.5), y + 1.5]`, over
 * `[x, x + width]`. A text block's own box spans `[y - ascent, y - ascent + height]` instead.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/drawing/LimitFinder.java:215-223
 */
const TEXT_INK_BASELINE_DROP = 1.5;

function addTextInk(box: InkBox, label: { x: number; y: number; width: number }, fontSize: number): void {
  addPoint(box, label.x, label.y - fontSize + TEXT_INK_BASELINE_DROP);
  addPoint(box, label.x + label.width, label.y + TEXT_INK_BASELINE_DROP);
}

/** {@link buildInkBox}'s render-time constant. */
interface InkBoxOptions {
  readonly iconSize?: number | undefined;
}

/**
 * The extent of what class draws itself: one `LimitFinder`-shaped pass over its clusters and leaves. Core walks the
 * lines (`class-svek-pass.ts`).
 */
export function buildInkBox(
  classifiers: readonly ClassifierGeo[],
  namespaces: readonly NamespaceGeo[],
  notes: readonly NoteGeo[],
  options: InkBoxOptions = {},
): InkBox {
  const iconSize = options.iconSize ?? VISIBILITY_ICON_SIZE;
  const box = newInkBox();
  for (const c of classifiers) addClassifierInk(box, c, iconSize);
  for (const n of namespaces) addNamespaceInk(box, n);
  addNoteInk(box, notes, classifiers);
  return box;
}
