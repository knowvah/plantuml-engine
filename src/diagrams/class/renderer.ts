/**
 * Class diagram SVG renderer: ClassGeometry + Theme → SVG string. No DOM, no async.
 *
 * Class draws its leaves as strings; core draws the clusters (#302), the lines and what surrounds a protected leaf,
 * each a klimt fragment put where upstream draws it (csd D3).
 */

import { sliceClassGeometryPage, type ClassGeometry } from './layout.js';
import { classifierLeaves, noteLeaves } from './class-geo-types.js';
import { resolveTips } from './note-tips-resolve.js';
import type { Theme } from '../../core/theme.js';
import type { RenderFragment } from '../../core/dispatcher.js';
import { diamondCanvases } from './class-diamond-extent.js';
import { beginClassDocument, finishClassDocument } from './renderer-document.js';
import { renderClassElk } from './renderer-elk.js';
import { renderClassLeaf, type ClassLeafRenderContext, type ClassLeafSink } from './renderer-leaf.js';
import { clusterFragments, linesFragment, untranslatedFragment, type ClassSvekPass } from './class-svek-lines.js';
import { mergeFragmentDefs } from '../../core/klimt/document-shell.js';
import { isExportScaled } from '../../core/scale-command.js';
import { withDeferredFormat } from '../../core/svg-format.js';

/** The solved pass of the page `record` is on; none on a hand-built geometry. */
function passOf(geo: ClassGeometry, record: { readonly page?: number }): ClassSvekPass | undefined {
  return geo.passes?.[record.page ?? 0];
}

/** Every cluster, before any node (`SvekResult.java:71-74`), drawn by core `Cluster#drawU`. */
function drawClusters(geo: ClassGeometry, sink: ClassLeafSink): void {
  for (const pass of geo.passes ?? []) {
    if (pass === undefined) continue;
    for (const cluster of clusterFragments(pass)) {
      sink.fragments.push(cluster);
      sink.children.push(cluster.body);
    }
  }
}

/** Every leaf, note or not, in `Bibliotekon#allNodes` order (`SvekResult.java:81-91`). */
function drawLeaves(geo: ClassGeometry, theme: Theme, sink: ClassLeafSink): void {
  const ctx: ClassLeafRenderContext = {
    theme,
    tips: resolveTips(noteLeaves(geo.leaves), classifierLeaves(geo.leaves)),
    measurer: geo.measurer,
    sprites: geo.sprites,
    around: (leaf) => {
      const pass = passOf(geo, leaf);
      return pass === undefined || leaf.uid === undefined ? undefined : untranslatedFragment(pass, leaf.uid);
    },
  };
  for (const leaf of geo.leaves) renderClassLeaf(leaf, ctx, sink);
}

/** Every line, after the last node (`SvekResult.java:93-99`). */
function drawLinks(geo: ClassGeometry, sink: ClassLeafSink): void {
  geo.passes?.forEach((pass, page) => {
    if (pass === undefined) return;
    const lines = linesFragment(pass, page);
    sink.fragments.push(lines);
    sink.children.push(lines.body);
  });
}

/**
 * Renders a class geometry into the fragment `core/assemble-svg.ts` closes the document around.
 *
 * Draws at 1x and hands on what the exporter scales by: it alone knows the chrome-composed dimension
 * (`core/TextBlockExporter.java:171-178, 316-320`). A document it will scale keeps every number unrounded until then, as
 * `SvgGraphics#format` multiplies before it rounds (`klimt/drawing/svg/SvgGraphics.java:540-542`).
 *
 * @param geo   - Pre-computed geometry from layoutClass().
 * @param rawTheme - Visual theme.
 */
export function renderClass(geo: ClassGeometry, rawTheme: Theme): RenderFragment {
  const deferred = isExportScaled(geo.scale, rawTheme.dpi);
  return {
    ...withDeferredFormat(deferred, () => drawClass(geo, rawTheme)),
    ...(geo.scale === undefined ? {} : { scaleSpec: geo.scale }),
    ...(rawTheme.dpi === undefined ? {} : { dpi: rawTheme.dpi }),
    ...(deferred ? { numbersDeferred: true as const } : {}),
  };
}

function drawClass(geo: ClassGeometry, rawTheme: Theme): RenderFragment {
  // cdd8 T3a: `!pragma layout elk` -- `CucaDiagram.java:478-479` picks the
  // ELK maker; its drawing replaces the svek body inside the same document.
  if (geo.elk !== undefined) return renderClassElk(geo, rawTheme);
  const doc = beginClassDocument(geo, rawTheme);
  const theme = doc.theme;
  const sink: ClassLeafSink = { children: [], fragments: [] };
  // A protected leaf and the lines both draw from the pass, so it is put back before the first of them.
  for (const pass of geo.passes ?? []) pass?.restore();
  drawClusters(geo, sink);
  drawLeaves(geo, theme, sink);
  drawLinks(geo, sink);

  const { children, fragments } = sink;
  return finishClassDocument(doc, geo, {
    body: children.join(''),
    canvases: [...fragments, ...diamondCanvases(geo)],
    // cdd6 T3b: `SvgGraphics#ensureVisible` (`SvgGraphics.java:135-142, 1041-1042`) -- each fragment's own extent,
    // which may pass the ink walk's.
    width: Math.max(geo.totalWidth, ...fragments.map((f) => f.width)),
    height: Math.max(geo.totalHeight, ...fragments.map((f) => f.height)),
    extraDefs: mergeFragmentDefs(fragments) ?? '',
  });
}

/** `renderClass` for one page of `geo`, 0-based, as it is drawn alone. */
export function renderClassPage(geo: ClassGeometry, theme: Theme, pageIndex: number): RenderFragment {
  return renderClass(sliceClassGeometryPage(geo, pageIndex), theme);
}
