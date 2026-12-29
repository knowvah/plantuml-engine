/**
 * Layout of a Chen EER diagram: `CucaDiagram#createImage`'s maker choice. Under `!pragma layout elk` the ELK maker
 * lays the diagram out (`CucaDiagram.java:478-479`); otherwise the core svek driver does
 * (`CucaDiagramFileMakerSvek#getTextBlock`: no simplifier for `CHEN_EER`, then `GraphvizImageBuilder#buildImage`, which
 * answers the 10x10 `EntityImageSimpleEmpty`, an `EntityImageDegenerated` for one root leaf with no link, or the solved
 * `SvekResult`), and the text block it answers is what the renderer draws.
 *
 * Port-only: the maker choice is `CucaDiagram#createImage`'s (`net/atmp/CucaDiagram.java:465-482`), which core
 * `CucaDiagram` does not port (the ELK maker is per engine, #305); the Smetana and TeaVM makers (`:467-481`) are never
 * chosen (CLAUDE.md, dot-engine never Smetana).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/CucaDiagramFileMakerSvek.java:59-87
 */
import type { ElkBackend } from '../../core/elk/elk-backend.js';
import { ELK_RENDER_SYNC_UNSUPPORTED } from '../../core/elk/layout-services.js';
import type { MyElkDrawing } from '../../core/elk/MyElkDrawing.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { CucaDiagramFileMakerSvek } from '../../core/svek/CucaDiagramFileMakerSvek.js';
import type { GraphvizImage } from '../../core/svek/GraphvizImageBuilder.js';
import { svekDriverSeamsOf } from '../../core/svek/svek-driver-seams.js';
import type { ChenEerDiagram } from './ChenEerDiagram.js';
import { layoutChenElk } from './layout-elk.js';

/** What a maker's `getTextBlock` answers: the svek driver's image, or the ELK drawing. */
export type ChenTextBlock = GraphvizImage | MyElkDrawing;

/** A diagram that asks for ELK must never fall back to dot-engine (`CucaDiagram.java:478-479`, `:950-952`). */
function requireElk(elk: ElkBackend | undefined): ElkBackend {
  if (elk === undefined) throw new Error(ELK_RENDER_SYNC_UNSUPPORTED);
  return elk;
}

/** The text block of `diagram`, per `CucaDiagram.java:478-482`. */
export function layoutChen(diagram: ChenEerDiagram, measurer: StringMeasurer, elk?: ElkBackend): ChenTextBlock {
  if (diagram.isUseElk()) return layoutChenElk(diagram, measurer, requireElk(elk));

  return new CucaDiagramFileMakerSvek(diagram).getTextBlock({ ...svekDriverSeamsOf(measurer), svekFrame: true });
}
