/**
 * The class layout under `!pragma layout elk` (cdd8 T3a, D3/D13): `CucaDiagram.java:478-479` picks the ELK maker for
 * such a diagram, and its `getTextBlock` (`elk/CucaDiagramFileMakerElk.java:477-499`) lays the entities out with ELK and
 * measures the resulting drawing.
 *
 * A leaf is core's image of its entity (`class-elk-adapter.ts`). Upstream has no degenerate shortcut here
 * (`GraphvizImageBuilder.java:209-211, 225-240` is svek's), so a one-class diagram is laid out by ELK too. Nor has this path the
 * same-class-width floor (`CucaDiagramFileMakerElk.java:468-469` only prints "NOT YET IMPLEMENTED"), `Kal` shields
 * (built by `SvekEdge`) or the hexagon polygon (`DotStringFactory.java:447-455`).
 */
import type { ElkBackend } from '../../core/elk/elk-backend.js';
import { makeElkLayout, type ElkMakerResult } from '../../core/elk/CucaDiagramFileMakerElk.js';
import { MyElkDrawing, newMyElkDrawing } from '../../core/elk/MyElkDrawing.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import type { Theme } from '../../core/theme.js';
import type { ClassDiagramAST } from './ast.js';
import { ClassElkAdapter } from './class-elk-adapter.js';

/** What lays an ELK page out. */
export interface ClassElkServices {
  readonly theme: Theme;
  readonly backend: ElkBackend;
}

/** What the ELK maker's `getTextBlock` hands its drawing: the adapter it read, and its three ordered maps. */
export interface ClassElkLayout {
  readonly adapter: ClassElkAdapter;
  readonly result: ElkMakerResult;
}

/** Lays a `!pragma layout elk` class page out through `backend`. (`CucaDiagramFileMakerElk.java:477-499`) */
export function layoutClassElk(
  ast: ClassDiagramAST,
  measurer: StringMeasurer,
  services: ClassElkServices,
): ClassElkLayout {
  const { backend, theme } = services;
  const { diagram } = ast;
  // `CucaDiagram#getTextBlock` builds the phantom groups before it picks a maker (`CucaDiagram.java:462-465`).
  diagram.eventuallyBuildPhantomGroups(undefined);
  const adapter = new ClassElkAdapter({ diagram, theme, stringBounder: new MeasurerStringBounder(measurer) });
  return { adapter, result: makeElkLayout(adapter, backend, newMyElkDrawing) };
}

/**
 * The drawing of a `!pragma layout elk` class page: the text block the ELK maker answers
 * (`CucaDiagramFileMakerElk.java:477-499`), which the export measures and draws as it does the svek maker's.
 */
export function elkTextBlock(ast: ClassDiagramAST, measurer: StringMeasurer, services: ClassElkServices): MyElkDrawing {
  const { adapter, result } = layoutClassElk(ast, measurer, services);
  return new MyElkDrawing(adapter, result.minMax, result);
}
