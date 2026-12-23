/**
 * Class diagram SVG renderer: ClassGeometry + Theme → SVG string. No DOM, no async.
 *
 * Class draws its clusters and leaves as strings; core draws the lines, the kermor notes and what surrounds a protected
 * leaf, each a klimt fragment put where upstream draws it (csd D3).
 */

import { sliceClassGeometryPage, type ClassGeometry, type NamespaceGeo } from './layout.js';
import { classifierLeaves, noteLeaves } from './class-geo-types.js';
import { resolveTips } from './note-tips-resolve.js';
import type { Theme } from '../../core/theme.js';
import type { RenderFragment } from '../../core/dispatcher.js';
import { wrapCluster } from './renderer-group.js';
import { groupCanvases, type DrawnCanvas } from './class-group-extent.js';
import { renderNamespaceFolder, renderNamespaceRect } from './class-namespace-shape.js';
import { renderNamespaceUSymbol } from './class-namespace-usymbol-shape.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { beginClassDocument, finishClassDocument } from './renderer-document.js';
import { renderClassElk } from './renderer-elk.js';
import { renderClassLeaf, type ClassLeafRenderContext, type ClassLeafSink } from './renderer-leaf.js';
import { groupNotesFragment, linesFragment, untranslatedFragment, type ClassSvekPass } from './class-svek-lines.js';
import { mergeFragmentDefs } from '../../core/klimt/document-shell.js';
import { isExportScaled } from '../../core/scale-command.js';
import { withDeferredFormat } from '../../core/svg-format.js';

/** G2 N17: the folder-tab outline (`USymbolFolder`'s tab-notch shape) --
 *  was a plain dashed rect, the single largest named G2 mechanism
 *  (104/718 fixtures). See `class-namespace-shape.ts` for the ported
 *  geometry + jar evidence. G2 N59: `skinparam packageStyle rect` selects
 *  the plain-`<rect>` `PackageStyle.RECTANGLE` variant instead -- see
 *  `renderNamespaceRect`'s own doc comment (measurer threaded, cdd-T26). */
function renderNamespace(
  geo: NamespaceGeo,
  theme: Theme,
  measurer: StringMeasurer | undefined,
): { readonly svg: string; readonly canvas?: DrawnCanvas } {
  // cdd-T12 (A2b E3): a container whose header stereotype NAMES a USymbol
  // (`package X <<Node>>`) draws that symbol's own `asBig` chrome instead
  // (`svek/Cluster.java:367-374` -> `ClusterDecoration.java:66-91`). Needs
  // a real `StringMeasurer` for the klimt draw seam -- absent only for
  // hand-built test fixtures (`class-geo-types.ts#ClassGeometry.measurer`),
  // which fall through to the plain-string folder path below exactly as
  // they did pre-T12.
  if (measurer !== undefined) {
    const drawn = renderNamespaceUSymbol(geo, theme, measurer);
    if (drawn !== undefined) return drawn;
  }
  const render = theme.packageStyle === 'rect' ? renderNamespaceRect : renderNamespaceFolder;
  return { svg: render(geo, theme, measurer) };
}

/** The solved pass of the page `record` is on; none on a hand-built geometry. */
function passOf(geo: ClassGeometry, record: { readonly page?: number }): ClassSvekPass | undefined {
  return geo.passes?.[record.page ?? 0];
}

/** The kermor notes of a cluster, which it draws before itself (`svek/Cluster.java:315-320`). */
function drawKermorNotes(geo: ClassGeometry, ns: NamespaceGeo, sink: ClassLeafSink): void {
  const pass = passOf(geo, ns);
  if (pass === undefined || ns.uid === undefined) return;
  const notes = groupNotesFragment(pass, ns.uid);
  if (notes === undefined) return;
  sink.fragments.push(notes);
  sink.children.push(notes.body);
}

/** Every cluster, before any node (`SvekResult.java:71-74`); a hidden one draws nothing at all (`svek/Cluster.java:312-313`).
 *  Answers the canvas each `USymbol` cluster was drawn on. */
function drawNamespaces(geo: ClassGeometry, theme: Theme, sink: ClassLeafSink): Map<string, DrawnCanvas> {
  const canvases = new Map<string, DrawnCanvas>();
  for (const ns of geo.namespaces) {
    if (ns.hidden === true) continue;
    drawKermorNotes(geo, ns, sink);
    // `Cluster#drawU` comments `group.getName()` (`svek/Cluster.java:322-324`), the quark name, not the label.
    const drawn = renderNamespace(ns, theme, geo.measurer);
    if (drawn.canvas !== undefined) canvases.set(ns.id, drawn.canvas);
    sink.children.push(wrapCluster(ns.quarkName ?? ns.label, ns.uid, ns.id, drawn.svg, ns.url));
  }
  return canvases;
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
  const usymbolGroups = drawNamespaces(geo, theme, sink);
  drawLeaves(geo, theme, sink);
  drawLinks(geo, sink);

  const { children, fragments } = sink;
  return finishClassDocument(doc, geo, {
    body: children.join(''),
    canvases: [...fragments, ...groupCanvases(geo, theme, usymbolGroups)],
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
