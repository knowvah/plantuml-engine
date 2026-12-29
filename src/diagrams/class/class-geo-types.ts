/**
 * A leaf core draws itself, at its corner (`SvekResult.java:81-86`): an empty package (#302). #303 moves the other
 * leaves onto one.
 */
export interface ClassCoreLeaf {
  readonly image: UDrawable;
  /** The image's own size, which no class sizer measures. */
  readonly width: number;
  readonly height: number;
  /** The document's back colour, which a background-relative colour of the image resolves against. */
  readonly backcolor: HColorOrPaint;
  /**
   * `nodeOther.getImage().getInnerPosition(nodeOther.getBestMatch(member), stringBounder)`: where the member a tip
   * points at is, in the image's frame; none when the leaf has no such member or its image answers none.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageTips.java:156-163
   */
  readonly innerPosition: (member: string) => XRectangle2D | undefined;
}

/**
 * Public geometry types for the class-diagram layout engine. Split out of
 * ./layout.ts (which re-exports them) to keep layout.ts under the
 * project's 500-line cap — mirrors `state/state-geo-types.ts`'s split.
 */
import type { ClassifierKind } from './ast.js';
import type { HColorOrPaint } from '../../core/klimt/color/ColorMapper.js';
import type { UDrawable } from '../../core/klimt/shape/UDrawable.js';
import type { XRectangle2D } from '../../core/klimt/geom/XRectangle2D.js';
// Type-only import cycle with class-elk-adapter.ts, erased at build. Revisit if either side becomes a value import.
import type { ClassElkAdapter } from './class-elk-adapter.js';
import type { ElkMakerResult } from '../../core/elk/CucaDiagramFileMakerElk.js';

export { isNoteGeo, isClassifierGeo, classifierLeaves, noteLeaves, type ClassLeafGeo } from './class-leaf-geo.js';

export interface ClassifierGeo {
  id: string;
  kind: ClassifierKind;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Core hides the leaf's image (`SvekResult.java:84`). */
  hidden?: boolean;
  /** The clear border of `EntityImageProtected` around the leaf, which the box includes (`GeneralImageBuilder.java:114`). */
  protectedBorder?: number;
  /** For kind 'descriptive': the keyword of its USymbol. */
  usymbol?: string;
  /** The entity's uid (`ent0002`). */
  uid: string;
  /** The page the leaf is drawn on, in a multi-page document. */
  page?: number;
  /** The entity's quark name, when it differs from `id`. */
  quarkName?: string;
  /** What core draws of the leaf: its image, and what class reads of it. */
  coreLeaf: ClassCoreLeaf;
}

export type { ClassGeometry, ClassPageBoundary } from './class-geo-geometry-types.js';

/**
 * cdd8 T3a: a `!pragma layout elk` class diagram's layout: what the ELK maker's `getTextBlock` hands its drawing
 * (`elk/CucaDiagramFileMakerElk.java:477-499`).
 *
 * - `adapter`: the adapter the maker read, whose leaf draw answers the maker's `LimitFinder` pass; the renderer draws
 *   through its `drawnBy`.
 * - `result`: the maker's three ordered maps and `minMax`.
 * - `leafGeos`: each node's leaf with its corner at (0, 0).
 */
export interface ClassElkGeometry {
  readonly adapter: ClassElkAdapter;
  readonly result: ElkMakerResult;
  readonly leafGeos: readonly ClassifierGeo[];
}
