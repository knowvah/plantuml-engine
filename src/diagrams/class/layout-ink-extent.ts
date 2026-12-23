/**
 * From a class page's block to its document: the outer margin and the canvas quirk of `TextBlockExporter`. The block's
 * own size comes from the solved pass (`class-svek-pass.ts`, `SvekResult#calculateDimension`).
 */
import { applyCucaDocumentMargin } from '../../core/TextBlockExporter.js';
import type { DocumentMargin } from '../../core/document-margin.js';
import type { Theme } from '../../core/theme.js';
import type { ClassGeometry } from './class-geo-geometry-types.js';

export interface ClassDocumentDims {
  readonly width: number;
  readonly height: number;
}

/**
 * `CucaDiagram#getDefaultMargins()` (0, 5, 5, 0), or the style's own, then `SvgGraphics#ensureVisible`'s truncating
 * `(int)(v + 1)`. The page's chrome is built around the block before either, so a page with chrome has this applied to
 * the chrome's output instead (`core/annotations/chrome-export.ts`).
 */
export function applyClassDocumentMargin(dims: ClassDocumentDims, margin?: DocumentMargin): ClassDocumentDims {
  return applyCucaDocumentMargin(dims, margin);
}

/**
 * The margin the exporter applies to a class or object document: the merged `{root, document}` style's `Margin` when
 * it has one (`theme.diagramMargin`), else `CucaDiagram#getDefaultMargins()` `(0, 5, 5, 0)`.
 * `undefined` is that default, so every caller keeps today's value when nothing sets a margin.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/TextBlockExporter.java:510-516
 */
export function classDocumentMargin(theme: Theme): DocumentMargin | undefined {
  return theme.diagramMargin;
}

/** `ClassGeometry.documentMargin` when a style set one, else nothing. */
export function documentMarginField(margin: DocumentMargin | undefined): { documentMargin?: DocumentMargin } {
  return margin === undefined ? {} : { documentMargin: margin };
}

/** The size fields of a page whose block is `block`. */
export function documentDimsFields(
  block: ClassDocumentDims,
  margin: DocumentMargin | undefined,
): Pick<ClassGeometry, 'totalWidth' | 'totalHeight' | 'rawWidth' | 'rawHeight'> {
  const total = applyClassDocumentMargin(block, margin);
  return { totalWidth: total.width, totalHeight: total.height, rawWidth: block.width, rawHeight: block.height };
}
