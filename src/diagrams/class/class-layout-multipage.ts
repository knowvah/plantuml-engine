/**
 * `newpage`: every page laid out on its own, then stacked into one document, and one page cut back out of the stack.
 */
import type { ClassDiagramAST } from './ast.js';
import type { Theme } from '../../core/theme.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { ClassGeometry, ClassLeafGeo, ClassPageBoundary, NamespaceGeo } from './class-geo-types.js';
import { shiftLeafGeo, shiftNamespaceGeo } from './class-layout-shift.js';
import type { ClassSvekPass } from './class-svek-lines.js';
import { layoutSinglePage } from './layout.js';

/**
 * Vertical gap (px) inserted between stacked pages. This offset is OURS, not
 * upstream's: upstream's `NewpagedDiagram` lays out each page as an
 * independent svek graph and (per `NewpagedDiagram.java`, which never
 * overrides `AbstractDiagram.getNbImages()`) the reference CLI only ever
 * exports page 1 as a separate file per source — there is no upstream
 * "stacked" rendering to match pixel-for-pixel. Since this library returns a
 * single SVG string rather than one file per page, we stack pages vertically
 * ourselves; see CHANGELOG.md.
 */
const NEWPAGE_GAP = 20;

/** The fields a page's export reads, off the page's own geometry (`TextBlockExporter.java:310-320`). */
function exportedBy(geo: ClassGeometry): ClassPageBoundary['exported'] {
  const { rawWidth, rawHeight, documentMargin, scale } = geo;
  return {
    ...(rawWidth === undefined ? {} : { rawWidth }),
    ...(rawHeight === undefined ? {} : { rawHeight }),
    ...(documentMargin === undefined ? {} : { documentMargin }),
    ...(scale === undefined ? {} : { scale }),
  };
}

/** A page's records name it by its index; the first page's stay as they are. */
function onPage<T extends { page?: number }>(geo: T, page: number): T {
  return page === 0 ? geo : { ...geo, page };
}

/**
 * Lays out every page as the standalone diagram it is (`NewpagedDiagram.java:87-162`), then stacks the geometries with
 * {@link NEWPAGE_GAP} between them. `themes` holds each page's own theme; a page without one reads the first page's.
 *
 * Each page starts its own uid sequence, so two pages hold the same `ent0001`. Draw the stack a page at a time through
 * {@link sliceClassGeometryPage}, as `renderSync` and `renderPagesSync` do: drawn whole, it would repeat those ids.
 */
export function layoutMultiPage(
  pages: ClassDiagramAST[],
  themes: readonly [Theme, ...Theme[]],
  measurer: StringMeasurer,
): ClassGeometry {
  const leaves: ClassLeafGeo[] = [];
  const namespaces: NamespaceGeo[] = [];
  const passes: (ClassSvekPass | undefined)[] = [];
  const pageBoundaries: ClassPageBoundary[] = [];
  let maxWidth = 0;
  let bottom = 0;
  pages.forEach((page, i) => {
    const y = i === 0 ? 0 : bottom + NEWPAGE_GAP;
    const geo = layoutSinglePage(page, themes[i] ?? themes[0], measurer);
    pageBoundaries.push({ y, width: geo.totalWidth, height: geo.totalHeight, exported: exportedBy(geo) });
    leaves.push(...geo.leaves.map((leaf) => onPage(shiftLeafGeo(leaf, 0, y), i)));
    namespaces.push(...geo.namespaces.map((ns) => onPage(shiftNamespaceGeo(ns, 0, y), i)));
    const pass = geo.passes?.[0];
    passes.push(pass === undefined ? undefined : { ...pass, pageY: y });
    maxWidth = Math.max(maxWidth, geo.totalWidth);
    bottom = y + geo.totalHeight;
  });
  return { totalWidth: maxWidth, totalHeight: bottom, leaves, namespaces, passes, pageBoundaries };
}

/**
 * One page of `geo`, 0-based, as it is laid out alone; `geo` itself when it is one page. `pageIndex` is clamped into
 * range, as `paginateSequence`'s is (`sequence-page.ts`).
 */
export function sliceClassGeometryPage(geo: ClassGeometry, pageIndex: number): ClassGeometry {
  const boundaries = geo.pageBoundaries;
  if (boundaries === undefined || boundaries.length <= 1) return geo;

  const index = Math.min(Math.max(pageIndex, 0), boundaries.length - 1);
  const { y, width, height, exported } = boundaries[index]!;
  const drawn = (record: { readonly page?: number }): boolean => (record.page ?? 0) === index;
  // A sliced page has no boundaries of its own: `getNbPages` counts them.
  const { pageBoundaries: _pageBoundaries, ...rest } = geo;
  return {
    ...rest,
    totalWidth: width,
    totalHeight: height,
    // Code review: `...exported` omits unset keys, so it cannot clear one inherited from the stacked geometry. Revisit
    // if layoutMultiPage ever sets rawWidth, rawHeight, documentMargin or scale at top level.
    ...exported,
    leaves: geo.leaves.filter(drawn).map((leaf) => shiftLeafGeo(leaf, 0, -y)),
    namespaces: geo.namespaces.filter(drawn).map((ns) => shiftNamespaceGeo(ns, 0, -y)),
    ...(geo.passes === undefined
      ? {}
      : {
          passes: geo.passes.map((pass, i) => (i === index && pass !== undefined ? { ...pass, pageY: 0 } : undefined)),
        }),
  };
}

/**
 * `PaginatedPlugin.getNbPages` for the class engine — the number of
 * standalone pages `layoutMultiPage` stacked, or 1 for every ordinary
 * (non-`newpage`) diagram. Mirrors `sequencePageCount`'s identical "always
 * >= 1" contract (`sequence-page.ts`).
 */
export function classPageCount(geo: ClassGeometry): number {
  return geo.pageBoundaries?.length ?? 1;
}

/**
 * `PaginatedPlugin.pageAst` for the class engine.
 *
 * `parser.ts#parseClass` mints `pages` such that `pages[0]` IS the
 * top-level AST itself (`state.pages[0]!.pages = state.pages`, `parser.ts:
 * 427`) — each entry, page 0 included, is already a fully independent
 * `ClassDiagramAST` carrying its OWN `annotations` (title/legend/caption/
 * header/footer), unlike sequence's single shared-timeline AST + per-
 * `newpage` title substitution (`sequencePageAst`). So this is a plain
 * index into `pages`, not a chrome-substitution step: page N's chrome is
 * whatever page N's own source declared, upstream's `NewpagedDiagram`
 * semantics (each page a complete, standalone diagram, `NewpagedDiagram
 * .java:87-162`).
 */
export function classPageAst(ast: ClassDiagramAST, pageIndex: number): ClassDiagramAST {
  return ast.pages?.[pageIndex] ?? ast;
}
