/**
 * A note's {@link NoteGeo}, at the box core laid its node out in (csd T14; class still draws its notes, #304).
 *
 * `EntityImageNote` is one node. `EntityImageTips` is one node for every tip of a side of its host, stacked; each tip
 * stays one geo, and `note-tips-resolve.ts` anchors it at draw time, as `EntityImageTips#drawU` does.
 */
import type { StringMeasurer } from '../../core/measurer.js';
import type { NoteOpale } from '../../core/svek/solved-opales.js';
import type { Theme } from '../../core/theme.js';
import type { ClassNote } from './ast.js';
import type { NoteGeo, TipRequest } from './note-layout-types.js';
import type { NoteMeasurement } from './note-layout-measure.js';

/** `EntityImageTips.java:72`'s `ySpacing`: below every tip, a lone one included. */
export const OPALE_Y_SPACING = 10;

/** What the solved pass says of a note besides its corner. */
export interface NotePlacement {
  readonly uid: string;
  readonly hidden: boolean;
  /** Set on a note core folded its link into (`solved-opales.ts`). */
  readonly opale?: NoteOpale | undefined;
}

/** The two font metrics a tip is anchored with. */
export type TipMetrics = Pick<TipRequest, 'baselineOffset' | 'rowHeight'>;

interface Corner {
  readonly x: number;
  readonly y: number;
}

function measuredFields(note: ClassNote, m: NoteMeasurement, corner: Corner) {
  return {
    id: note.id,
    x: corner.x,
    y: corner.y,
    width: m.width,
    height: m.height,
    lines: m.lines,
    lineWidths: m.lineWidths,
    lineAtoms: m.lineAtoms,
    lineHeights: m.lineHeights,
    lineDividers: m.lineDividers,
    lineTables: m.lineTables,
    ...(note.target !== undefined ? { target: note.target } : {}),
    ...(note.color !== undefined ? { color: note.color } : {}),
    ...(note.stereotype !== undefined ? { stereotype: note.stereotype } : {}),
    ...(note.url !== undefined ? { url: note.url } : {}),
  };
}

function placementFields({ uid, hidden, opale }: NotePlacement) {
  return { uid, ...(hidden ? { hidden: true as const } : {}), ...(opale === undefined ? {} : { opale }) };
}

export function noteGeoAt(note: ClassNote, m: NoteMeasurement, corner: Corner, placement: NotePlacement): NoteGeo {
  return { ...measuredFields(note, m, corner), kind: 'note', ...placementFields(placement) };
}

export function tipMetricsOf(theme: Theme, measurer: StringMeasurer): TipMetrics {
  const font = { family: theme.fontFamily, size: theme.fontSize };
  return { baselineOffset: font.size - measurer.getDescent(font, ''), rowHeight: font.size };
}

/**
 * The tips of one node, each below the one before it.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageTips.java:132-187
 */
export function tipGeosAt(
  tips: readonly { readonly note: ClassNote; readonly measure: NoteMeasurement }[],
  corner: Corner,
  placement: NotePlacement,
  metrics: TipMetrics,
): NoteGeo[] {
  let y = corner.y;
  return tips.map(({ note, measure }) => {
    const geo: NoteGeo = {
      ...measuredFields(note, measure, { x: corner.x, y }),
      kind: 'tips',
      // A TIPS leaf is built from a `note <position> of A::member`, which always has both. The jar takes `left|right`
      // only (`CommandFactoryTipOnEntity.java:90,111`); a multi-line `note top|bottom of A::member` also reaches here.
      // Revisit if the parser's tip grammar is tightened.
      tipRequest: { member: note.targetPort!, position: note.position!, ...metrics },
      ...placementFields(placement),
    };
    y += measure.height + OPALE_Y_SPACING;
    return geo;
  });
}
