/**
 * The class document body under `!pragma layout elk` (cdd8 T3a): the
 * `MyElkDrawing` the maker returned (`CucaDiagramFileMakerElk.java:498`),
 * drawn in place of the svek body inside the same document
 * (`renderer-document.ts`).
 *
 * `MyElkDrawing` draws through klimt; each node is the class engine's own
 * string-drawn leaf (`renderer-leaf.ts`), translated to its ELK corner
 * (`MyElkDrawing.java:131-142`) and spliced into the klimt document at its
 * place in the draw order: clusters, then nodes, then edges (`:110-114`).
 * The splice bypasses `SvgGraphics#ensureVisible`, so the leaf's own extent
 * is added back from its box -- `SvgGraphics.java:639`'s
 * `ensureVisible(x + width + 2 * deltaShadow, y + height + 2 * deltaShadow)`
 * for the `URectangle` that bounds every class leaf.
 */
import type { ClassGeometry } from './class-geo-types.js';
import type { Theme } from '../../core/theme.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { RenderFragment } from '../../core/dispatcher.js';
import { MyElkDrawing } from '../../core/elk/MyElkDrawing.js';
import { renderDrawableToFragment, type DrawableFragment } from '../../core/klimt/document-shell.js';
import { CUCA_DOCUMENT_MARGIN, type DocumentMargin } from '../../core/document-margin.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import type { UDrawable } from '../../core/klimt/shape/UDrawable.js';
import { beginClassDocument, finishClassDocument } from './renderer-document.js';

/** The drawing translated by the style margin (`TextBlockExporter.java:284`); untouched when no style sets one. */
function marginedDrawing(drawing: MyElkDrawing, margin: DocumentMargin | undefined): UDrawable {
  if (margin === undefined) return drawing;
  return { drawU: (ug) => drawing.drawU(ug.apply(new UTranslate(margin.left, margin.top))) };
}

/**
 * The drawing as a fragment: translated by the style margin (`TextBlockExporter.java:284`) and seeded with
 * `calculateFinalDimension` over the same margin as `ensureVisible`'s `minDim` (`:199-203`).
 */
function drawElk(drawing: MyElkDrawing, geo: ClassGeometry, measurer: StringMeasurer): DrawableFragment {
  const margin = geo.documentMargin ?? CUCA_DOCUMENT_MARGIN;
  return renderDrawableToFragment(marginedDrawing(drawing, geo.documentMargin), {
    width: (geo.rawWidth ?? 0) + margin.left + margin.right,
    height: (geo.rawHeight ?? 0) + margin.top + margin.bottom,
    measurer,
    uid: 'class-elk',
  });
}

/**
 * Renders `geo` (which must carry `elk`) as `renderClass` would.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/elk/MyElkDrawing.java:110-148
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/TextBlockExporter.java:159-180
 */
export function renderClassElk(geo: ClassGeometry, rawTheme: Theme): RenderFragment {
  const elk = geo.elk;
  if (elk === undefined) throw new Error('renderClassElk: the geometry has no ELK layout');
  const doc = beginClassDocument(geo, rawTheme);
  const drawn = drawElk(new MyElkDrawing(elk.adapter, elk.result.minMax, elk.result), geo, geo.measurer);
  return finishClassDocument(doc, geo, {
    body: drawn.body,
    width: drawn.width,
    height: drawn.height,
    extraDefs: drawn.extraDefs ?? '',
  });
}
