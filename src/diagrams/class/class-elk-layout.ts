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
import type { StringMeasurer } from '../../core/measurer.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import type { Theme } from '../../core/theme.js';
import type { ClassDiagramAST } from './ast.js';
import { ClassElkAdapter } from './class-elk-adapter.js';
import type { ClassGeometry } from './class-geo-types.js';
import { ClassLeafImages } from './class-leaf-image.js';
import { classDocumentMargin, documentDimsFields, documentMarginField } from './layout-ink-extent.js';
import { drawnPage, scaleField } from './layout.js';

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
  const images = new ClassLeafImages({ ast: page, theme, measurer, portionShower: diagram });
  const stringBounder = new MeasurerStringBounder(measurer);
  const adapter = new ClassElkAdapter({ ast: page, diagram, images, theme, stringBounder });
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
    measurer,
    elk: { adapter, result, leafGeos: adapter.leafGeos() },
  };
}
