/**
 * The class layout under `!pragma layout elk` (cdd8 T3a, D3/D13): `CucaDiagram.java:478-479` picks the ELK maker for
 * such a diagram, and its `getTextBlock` (`elk/CucaDiagramFileMakerElk.java:477-499`) lays the entities out with ELK and
 * measures the resulting drawing.
 *
 * The page and its leaves are the svek path's own (`layout.ts`). Upstream has no degenerate shortcut here
 * (`GraphvizImageBuilder.java:209-211, 225-240` is svek's), so a one-class diagram is laid out by ELK too. Nor has this path the
 * same-class-width floor (`CucaDiagramFileMakerElk.java:468-469` only prints "NOT YET IMPLEMENTED"), `Kal` shields
 * (built by `SvekEdge`) or the hexagon polygon (`DotStringFactory.java:447-455`).
 */
import type { ElkBackend } from '../../core/elk/elk-backend.js';
import { makeElkLayout } from '../../core/elk/CucaDiagramFileMakerElk.js';
import { MyElkDrawing, newMyElkDrawing } from '../../core/elk/MyElkDrawing.js';
import { LimitFinder } from '../../core/klimt/drawing/LimitFinder.js';
import { UEmpty } from '../../core/klimt/shape/UEmpty.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import type { Theme } from '../../core/theme.js';
import type { ClassDiagramAST } from './ast.js';
import { ClassElkAdapter, type ClassElkLeafDrawer } from './class-elk-adapter.js';
import type { ClassGeometry } from './class-geo-types.js';
import { buildInkBox } from './class-ink-box.js';
import { shiftClassifierGeo } from './class-layout-shift.js';
import { ClassLeafImages } from './class-leaf-image.js';
import { iconSizeOf } from './class-visibility-icon.js';
import { classDocumentMargin, documentDimsFields, documentMarginField } from './layout-ink-extent.js';
import { drawnPage, preMeasureClassifiers, scaleField } from './layout.js';

/**
 * The leaf draw of the maker's `LimitFinder` pass (`TextBlockUtils.getMinMax(new MyElkDrawing(...), stringBounder,
 * false)`, `CucaDiagramFileMakerElk.java:495-496`): the leaf's ink, by the svek ink walk's own per-leaf rules
 * (`class-ink-box.ts`), drawn as the plain box it spans.
 */
function inkLeafDrawer(theme: Theme): ClassElkLeafDrawer {
  const inkOptions = { iconSize: iconSizeOf(theme) };
  return (leaf, ug, corner) => {
    if (!(ug instanceof LimitFinder)) throw new Error('class ELK: the layout adapter draws into a LimitFinder only');
    const box = buildInkBox([shiftClassifierGeo(leaf, corner.x, corner.y)], [], inkOptions);
    ug.apply(new UTranslate(box.minX, box.minY)).draw(new UEmpty(box.maxX - box.minX, box.maxY - box.minY));
  };
}

/** Lays a `!pragma layout elk` class diagram out through `backend`. (`CucaDiagramFileMakerElk.java:477-499`) */
export function layoutClassElk(
  ast: ClassDiagramAST,
  skinTheme: Theme,
  measurer: StringMeasurer,
  backend: ElkBackend,
): ClassGeometry {
  const theme = ast.sprites === undefined ? skinTheme : { ...skinTheme, sprites: ast.sprites };
  const page = drawnPage(ast, theme);
  const { diagram } = ast;
  // `CucaDiagram#getTextBlock` builds the phantom groups before it picks a maker (`CucaDiagram.java:462-465`).
  diagram.eventuallyBuildPhantomGroups(undefined);
  const images = new ClassLeafImages({
    ast: page,
    theme,
    measurer,
    measured: preMeasureClassifiers(page, theme, measurer),
    portionShower: diagram,
  });
  const stringBounder = new MeasurerStringBounder(measurer);
  const adapter = new ClassElkAdapter({ ast: page, diagram, images, theme, stringBounder }, inkLeafDrawer(theme));
  const result = makeElkLayout(adapter, backend, newMyElkDrawing);
  // `TextBlockExporter#calculateFinalDimension` (`TextBlockExporter.java:310-314`) over the drawing's own dimension
  // (`MyElkDrawing.java:339-346`).
  const raw = new MyElkDrawing(adapter, result.minMax, result).calculateDimension(stringBounder);
  const margin = classDocumentMargin(theme);
  return {
    ...documentDimsFields({ width: raw.getWidth(), height: raw.getHeight() }, margin),
    ...documentMarginField(margin),
    ...scaleField(ast),
    leaves: [],
    elk: { adapter, result, leafGeos: adapter.leafGeos() },
  };
}
