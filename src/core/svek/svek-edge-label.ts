/**
 * The label a `SvekEdge` draws, in its two port-only shapes. Upstream draws one `labelText` block at the DOT label
 * table's corner (`SvekEdge.java:951-954`, `:1002-1005`): every core caller hands that block
 * ({@link SvekEdgeBlockLabel}); description's simplified data model still hands its label as text
 * ({@link SvekEdgeTextLabel}) until its step mission (#335) moves it onto the core driver.
 */
import type { TextBlock } from '../klimt/shape/TextBlock.js';

/** `CucaNote#getPosition()` of a `note on link` (`SvekEdge.java:318-325`). */
export type SvekLinkNotePosition = 'left' | 'right' | 'top' | 'bottom';

/** The `EntityImageNoteLink` block `SvekEdge.java:312-326` merges with the label text. */
export interface SvekEdgeLabelNote {
  readonly block: TextBlock;
  readonly position: SvekLinkNotePosition;
}

/** A core caller's label: `labelText`, the block the DOT table measured, drawn as is at the table corner. */
export interface SvekEdgeBlockLabel {
  readonly block: TextBlock;
  /** The CENTRE of the DOT label table the engine placed (the jar's corner is `SvekEdge#getXY`). */
  readonly x: number;
  readonly y: number;
  /** The label table graphviz was given (`SvekEdge#appendTable`'s `(int)`-truncated `WIDTH`/`HEIGHT`). */
  readonly w: number;
  readonly h: number;
}

/** Description's label, as text. */
export interface SvekEdgeTextLabel {
  readonly block?: undefined;
  readonly text: string;
  /** A `note on link`: the label block becomes `mergeLR/TB(labelOnly, note)` by `position`, drawn at the table
   *  corner (`SvekEdge.java:951-954`). Needs `w`/`h`. */
  readonly note?: SvekEdgeLabelNote;
  /** With `w`/`h`: the CENTRE of the DOT label table, as {@link SvekEdgeBlockLabel}'s; without, the text origin. */
  readonly x: number;
  readonly y: number;
  /** The label table graphviz was given. When both are present the label is drawn as `SvekEdge#drawU` does
   *  (`:951-954`): the text block at the table corner plus `labelShield`, inside its `marginLabel`. Absent for the
   *  link-note labels, which keep `x`/`y` as the text origin. */
  readonly w?: number;
  readonly h?: number;
}

export type SvekEdgeLabel = SvekEdgeBlockLabel | SvekEdgeTextLabel;
