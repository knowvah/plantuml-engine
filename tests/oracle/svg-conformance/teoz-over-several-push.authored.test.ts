/**
 * Authored teoz-over-several-push gate (tosp, issue #268): in a teoz `&` run, a note over several participants and the
 * tile beside it are pushed apart. `PlayingSpace#ensureDisjoint` (`teoz/PlayingSpace.java:238-286`) calls
 * `bMin.ensureBiggerThan(aMax)` unless the pair shares an anchor (`:263-264`) or `cannotPushApart` holds (`:280-281`,
 * `:294-311`). For `NotePosition.OVER_SEVERAL`, `NoteTile#getMinX` is `min(getX, ls1.posB)` and `getMaxX` is
 * `max(getX + used, ls2.posD)` (`NoteTile.java:315-332`), where `getX` is `middle(ls1.posC, ls2.posC) - used / 2`
 * (`:191-209`) and `used` is `max(preferred, ls2.posD - ls1.posB)` read before the row is solved (`:176-188`).
 *
 * Rows are the `.puml` files under `tests/fixtures/teoz-over-several-push/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`, pin `1b659af4e`). A ZERO row has 0 `compareSvg` diffs and the jar's comments
 * (`svg-comments.ts`). Every row carries `!pragma teoz true`.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describeAuthoredRows } from '../../helpers/authored-rows.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/teoz-over-several-push');

/** Rows with 0 diffs and the jar's comments, all 2026-12-17. */
const ZERO: readonly string[] = [
  // The issue's repro: the note over A, B is the left tile, `& note left of C` the right one.
  'issue-over-left-of',
  // Beside a `note over` one participant.
  'over-over',
  // `note over B, A`: `posD(A) - posB(B) < 0`, so `used` falls back to the preferred width (`NoteTile.java:183-186`).
  'over-reversed-left-of',
  // Beside a `note right of`: the push is registered but slack, 0 on the base too.
  'over-right-of',
  // A run of three: a message, the note over several, a `note left of`; each later tile clears every earlier one.
  'over-run-of-three',
  // `note over A, A`: two anchors on one participant, still `OVER_SEVERAL`.
  'over-same-twice',
  // Spanning three participants: `used` reads `posD(C) - posB(A)`.
  'over-three-wide',
  // `hnote`/`rnote`: the same tile, another component.
  'over-hnote-rnote',
  // Beside a group: the group's `getMinX` is pushed past the note's `getMaxX`.
  'over-then-group',
  // Beside a message.
  'over-then-message',
  // Two notes over several: the right one's `getMinX` holds its midpoint and its `posB` (`RealMin.java:77-81`).
  'over-then-over',
  // A note narrower than its heads: `getMaxX` is `posD(B)`.
  'over-wide-left-of',
  // A long first head: `used` is the heads' span, not the preferred width.
  'over-left-of-wide-gap',
  // The note as the right tile after a `note right of`: both ends move through `RealMiddle2` (`:71-74`).
  'right-of-then-over',
  // The same with the note's participants written right to left.
  'right-of-then-over-reversed',
  // Controls, at 0 on the base too.
  // A message then the note: the note is the right tile, already clear.
  'message-then-over',
  // A reverse message then the note.
  'reverse-message-then-over',
  // An activated participant under the note.
  'over-activated',
  // A box around the note's two participants: `ensureOwnBoxClearsNote` (`NoteTile.java:240-254`).
  'over-box',
  // `note over A, C` beside `& note left of B`: `cannotPushApart` holds (`PlayingSpace.java:294-311`).
  'over-left-of-same-end',
  // `/` groups (`NotesTile`): each member's `getX`/`getX2`, a midpoint for one over several (`NotesTile.java:228-246`).
  // The over-several member first, a `note over C` second, then `& note left of D`.
  'notes-group-then-right',
  // The over-several member second: the group's anchor is still its first member's participant.
  'notes-group-several-second',
  // Push-forward probes, each with its jar oracle, all 2026-12-17.
  // A `/` group of two notes over several: two midpoints per side (base 20 diffs).
  'notes-group-two-several',
  // The note in the middle of a run of four: every later tile clears it (base 59).
  'over-middle-of-four',
  // Beside a self message: the loop's `getMinX` is pushed past the note's `getMaxX` (base 20).
  'over-then-self',
  // Beside a message to a created participant: `cannotPushApart` holds (`B` is the note's end), 0 on the base too.
  'over-then-create',
];

// Held out, not at 0: a note over several INSIDE a group branch beside `&`
// (`plans/teoz-over-several-push/measurements/side/group-with-over-then-left-of`, 34 diffs, jar oracle beside it).
// Upstream folds a standalone note child into the group's footprint (`GroupingTile.java:205-213`), the port's
// `otherChild` does not: #379, out of this mission's scope (decisions.md, "Out of scope").
describeAuthoredRows({ title: 'teoz-over-several-push authored rows', fixtures: FIXTURES, rows: ZERO });
