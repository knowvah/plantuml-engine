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
import type { TitledXdotLinks } from '../../core/xdot-export/titled-xdot-picture.js';
import { stateXdotPicture } from './state-xdot.js';

/**
 * What `layoutSync` hands `render`: the maker's text block, the diagram it was laid out from and the measurer; and
 * for the xdot export the links of the source, which the diagram no longer holds in full once it is laid out.
 */
export type StateLayout = TitledExportInput<StateDiagram> & TitledXdotLinks;

/** `DiagramType.STATE.name()`: the printed `data-diagram-type` and the routing key. @see TextBlockExporter.java:404-406 */
const STATE_ROUTE: TitledExportRoute = { route: 'STATE', printed: 'STATE' };

/**
 * The text block of the parsed diagram. The driver consumes `ast.diagram` (`Entity#overrideImage` rewrites its
 * groups), so each parsed AST is laid out once.
 */
export function layoutState(ast: StateDiagramAST, measurer: StringMeasurer): StateLayout {
  const diagram = ast.diagram;
  if (diagram === undefined) throw new Error('a state layout without its parsed StateDiagram');
  // Port-only, for the xdot export: the driver takes the links inside a composite that no link crosses out of the
  // diagram when it makes that composite an image of its own (`abel/Entity.java:405-407`).
  const links = [...diagram.getLinks()];
  const textBlock = new CucaDiagramFileMakerSvek(diagram).getTextBlock(svekDriverSeamsOf(measurer));
  return { textBlock, diagram, measurer, links };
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

  // ADR-004, decision 1 (`state-xdot.ts`).
  xdotPicture: stateXdotPicture,
};
