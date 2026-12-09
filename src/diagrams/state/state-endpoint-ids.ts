/**
 * The ids state's geometry gives what it reads back from a layout: the root's `[*]` circles (`scopedPseudoIds`) and
 * a note's own link.
 * Moved out of the former `state-dot-graph.ts` when state moved onto the core svek driver (#334).
 *
 * Port-only: upstream keys every node and edge by entity and link uid. State's renderer ids (`renderer-uid.ts`) are
 * separate and do not use these.
 */

/** The root's shared start circle (`StateDiagram#getStart`, one per scope). */
export const INITIAL_ID = '__initial__';
/** The root's shared end circle (`StateDiagram#getEnd`). */
export const FINAL_ID = '__final__';
/** A note's own link: `<prefix><note id>`. */
export const NOTE_EDGE_ID_PREFIX = '__noteedge_';
