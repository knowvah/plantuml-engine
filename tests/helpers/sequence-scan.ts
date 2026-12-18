/**
 * The head widths a sequence scan reads (tosp D2): `computeParticipantLayout` measures every head before
 * `scanMessageLabels`, whose `NoteTile#getUsedWidth` reads `posD(ls2) - posB(ls1)` with the heads laid end to end
 * (`teoz/NoteTile.java:176-188`). Tests that call `scanMessageLabels` directly measure them the same way.
 */
import type { StringMeasurer } from '../../src/core/measurer.js';
import { defaultTheme, type Theme } from '../../src/core/theme.js';
import type { Participant, SequenceDiagramAST } from '../../src/diagrams/sequence/ast.js';
import { computeParticipantWidths } from '../../src/diagrams/sequence/sequence-layout-participants.js';

/** Each sorted head's preferred width, as `computeParticipantLayout` measures it. */
export function headWidthsOf(
  ast: SequenceDiagramAST,
  sorted: readonly Participant[],
  measurer: StringMeasurer,
  theme: Theme = defaultTheme,
): number[] {
  return computeParticipantWidths(sorted, { theme, measurer, sprites: ast.sprites });
}
