/**
 * State diagram plugin: `StateDiagramFactory` (parse), the core svek driver (layout) and core's export of the maker's
 * text block (render). The root pass is drawn by `SvekResult#drawU`, and a composite by the image the driver overrode
 * its group with (`InnerStateAutonom`, `ConcurrentStates`), as upstream draws them.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/CucaDiagramFileMakerSvek.java:59-87
 */

import type { SyncPlugin } from '../../core/dispatcher.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { CucaDiagramFileMakerSvek } from '../../core/svek/CucaDiagramFileMakerSvek.js';
import { svekDriverSeamsOf } from '../../core/svek/svek-driver-seams.js';
import {
  exportTitledTextBlock,
  type TitledExportInput,
  type TitledExportRoute,
} from '../../core/titled-text-block-export.js';
import type { StateDiagramAST } from './ast.js';
import { parseState } from './parser.js';
import type { StateDiagram } from './StateDiagram.js';

/** What `layoutSync` hands `render`: the maker's text block, the diagram it was laid out from and the measurer. */
export type StateLayout = TitledExportInput<StateDiagram>;

/** `DiagramType.STATE.name()`: the printed `data-diagram-type` and the routing key. @see TextBlockExporter.java:404-406 */
const STATE_ROUTE: TitledExportRoute = { route: 'STATE', printed: 'STATE' };

/**
 * The text block of the parsed diagram. The driver consumes `ast.diagram` (`Entity#overrideImage` rewrites its
 * groups), so each parsed AST is laid out once.
 */
export function layoutState(ast: StateDiagramAST, measurer: StringMeasurer): StateLayout {
  const diagram = ast.diagram;
  if (diagram === undefined) throw new Error('a state layout without its parsed StateDiagram');
  // The pass stays in the jar's svek frame: under a `mainframe` it is drawn there, unmoved (DiagramChromeFactory.java:298-304).
  const seams = { ...svekDriverSeamsOf(measurer), svekFrame: true };
  const textBlock = new CucaDiagramFileMakerSvek(diagram).getTextBlock(seams);
  return { textBlock, diagram, measurer };
}

export const statePlugin: SyncPlugin<StateDiagramAST, StateLayout> = {
  type: 'state',

  // D6 (cdd6-T1c): forwards `options.assetStore` to `parseState`, mirroring
  // `class/parser.ts:317-318` / `description/index.ts:59-67` — see
  // `.agent-notes/cdd5-T3-assetstore-gap.md` for the gap this closes.
  parse(block, options) {
    return parseState(block, options);
  },

  layoutSync(ast, _theme, measurer) {
    return layoutState(ast, measurer);
  },

  render(layout, theme) {
    return exportTitledTextBlock(layout, STATE_ROUTE, theme);
  },
};
