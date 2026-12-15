import { Failable } from '../../../core/gantt/Failable.js';
import type { CaptureLookup } from '../../../core/ubrex/CaptureLookup.js';
import { UBrexLeaf } from '../../../core/ubrex/builder/UBrexLeaf.js';
import type { UBrexPart } from '../../../core/ubrex/builder/UBrexPart.js';
import type { GanttDiagram } from '../GanttDiagram.js';
import type { Something } from './Something.js';

/**
 * ComplementHappensAlone -- the complement of `[Task] happens` when no date follows (`Verbs.happensAlone`): the
 * last letter of "happens", then nothing else on the line. Without the end anchor, `happens at garbage` would be
 * accepted and the garbage ignored.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/gantt/lang/ComplementHappensAlone.java:47-62
 */
export class ComplementHappensAlone implements Something<GanttDiagram> {
  toUnicodeBracketedExpressionComplement(): UBrexPart {
    return new UBrexLeaf('s 〇*〴s 〒$');
  }

  /** `new Object()`. */
  getMe(_gantt: GanttDiagram, _arg: CaptureLookup): Failable<object> {
    return Failable.ok({});
  }
}
