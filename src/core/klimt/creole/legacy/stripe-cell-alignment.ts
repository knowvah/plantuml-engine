/**
 * `StripeSimple#manageCellAlignment`: the alignment marker that may open a stripe's line.
 *
 * `StripeSimple#analyzeAndAdd` runs it first on every line it is given (`StripeSimple.java:148`), a table cell's
 * sub-line and a plain line alike, so `<r> text` on a note line right-aligns that line.
 *
 * @see StripeSimple.java:160-197
 */
import { HorizontalAlignment } from '../../geom/HorizontalAlignment.js';

/** The markers in the order upstream's `if`/`else` chain tries them (`StripeSimple.java:168-190`). */
const MARKERS: readonly (readonly [string, HorizontalAlignment])[] = [
  ['<l>', HorizontalAlignment.LEFT],
  ['<left>', HorizontalAlignment.LEFT],
  ['<center>', HorizontalAlignment.CENTER],
  ['<c>', HorizontalAlignment.CENTER],
  ['<right>', HorizontalAlignment.RIGHT],
  ['<r>', HorizontalAlignment.RIGHT],
];

/** A line without its marker, and the alignment the marker set; `alignment` is absent when the line opens with none. */
export interface ManagedCellAlignment {
  readonly line: string;
  readonly alignment?: HorizontalAlignment;
}

/** Strips the one marker `line` opens with. Only the first match counts: `<r><c>x` keeps `<c>x` as its text. */
export function manageCellAlignment(line: string): ManagedCellAlignment {
  const marker = MARKERS.find(([text]) => line.startsWith(text));
  return marker === undefined ? { line } : { line: line.slice(marker[0].length), alignment: marker[1] };
}
