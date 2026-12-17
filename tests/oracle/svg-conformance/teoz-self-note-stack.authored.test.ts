/**
 * Authored teoz-self-note-stack gate (tsn, issue #240): two or more `left`/`right` notes on one self message stack
 * outward. Since upstream `be41235dc` (#2939) `TileBuilder.buildOne` (`teoz/TileBuilder.java:102-121`) wraps the tile
 * built so far once per note, and each self wrapper reads the tile it wraps: `CommunicationTileSelfNoteRight` places its
 * note at `tile.getMaxX()` (`:111-113`) and draws to `tile.getDrawnMaxX() + width` (`:176-180`);
 * `CommunicationTileSelfNoteLeft` ends its note at `tile.getMinX()` (`:111-116`) and draws from `tile.getDrawnMinX() -
 * width` (`:176-180`). Each one's `ensureOwnBoxClearsNote` reads its own extent (`...Right.java:148-153`,
 * `...Left.java:155-160`).
 *
 * Rows are the `.puml` files under `tests/fixtures/teoz-self-note-stack/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`). A ZERO row has 0 `compareSvg` diffs and the jar's comments (`svg-comments.ts`).
 * Upstream's `T37.0N` rows have no teoz pragma; the jar draws them with the same geometry either way.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describeAuthoredRows } from '../../helpers/authored-rows.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/teoz-self-note-stack');

/** Rows with 0 diffs and the jar's comments, all 2026-12-15. */
const ZERO: readonly string[] = [
  // Upstream `T37.01`: one note per side, each on the bare loop.
  'T37.01-self-note-left-then-right',
  // Upstream `T37.02`: the second left note ends at the first one's `getMinX`.
  'T37.02-self-note-left-twice',
  // Upstream `T37.03`: right then left, each on the bare loop.
  'T37.03-self-note-right-then-left',
  // Upstream `T37.04`: the second right note starts at the first one's `getMaxX`.
  'T37.04-self-note-right-twice',
  // Upstream `T37.05`: a message between two participants, untouched by the self wrappers.
  'T37.05-two-participants-note-right-then-left',
  // The issue's right repro.
  'issue-right-twice',
  // The issue's left repro.
  'issue-left-twice',
  // Three rights: each wrapper reads the one before it.
  'right-three',
  // A reverse loop (`B <- B`): the left chain starts at `posC - getCompWidth`.
  'left-twice-reverse',
  // A box margin that clears both right notes (`ensureOwnBoxClearsNote`, `...Right.java:148-153`).
  'right-twice-box',
  // A box margin that clears both left notes (`...Left.java:155-160`).
  'left-twice-box',
  // An activated participant: the loop's `posC2` moves the chain.
  'right-twice-activation',
  // A group frame folds the outer wrapper's `getDrawnMaxX` (`...Right.java:176-180`).
  'right-twice-group',
  // A `bottom` wrapper between two rights, narrower than the first right's reach.
  'right-bottom-right',
  // A `bottom` wrapper wider than the first right: its `getMaxX` (`CommunicationTileNoteBottomTopAbstract:147-154`).
  'right-widebottom-right',
  // A group around a reverse loop with two lefts: the frame folds the outer `getDrawnMinX`.
  'group-left-twice-reverse',
  // A group around alternating sides: each side's chain grows independently.
  'group-right-left-right',
  // A group clears the outer right through a `bottom` wrapper: `GroupingTile#stableMaxX` (`:554-571`) reads
  // `tile.getDrawnMaxX() + width`, and the bottom wrapper's drawn max is its `getMaxX` (`Tile.java:89-91`).
  'group-right-bottom-right',
  // Push-forward probes, each with its jar oracle, all 2026-12-15.
  // The same through a `top` wrapper (`CommunicationTileNoteTop` shares `getMaxX`).
  'group-right-top-right',
  // A `bottom` wrapper outermost: not on the `stableMaxX` whitelist, so it pushes nothing.
  'group-right-bottom-outer',
  // Two lefts with a `bottom` between, forward loop: layout and drawn min coincide at `posC`.
  'group-left-bottom-left',
  // The same on a reverse loop: the bottom wrapper hands the outer left its layout `getMinX` (`posC - getCompWidth`).
  'group-left-bottom-left-reverse',
  // Two rights on a reverse loop (`getMaxX` is `posC2`), inside a group.
  'group-right-twice-reverse',
  // Two rights on a reverse loop.
  'right-twice-reverse',
  // Three lefts.
  'left-three',
  // Code-review probes, each with its jar oracle, all 2026-12-15.
  // A reverse loop on an activated lifeline: `getMinX` and `getDrawnMinX` carry `liveDeltaWidthAdjustment`
  // (`CommunicationTileSelf.java:258-259,288-289`), and both lefts stack from there.
  'left-twice-reverse-activation',
  // The same inside a group: the frame folds the adjusted outer `getDrawnMinX`.
  'group-left-twice-reverse-activation',
  // Two rights on an activated reverse loop: `getMaxX` is `posC2`, the adjustment moves only the min.
  'right-twice-reverse-activation',
  // A box margin through a `bottom` wrapper between two rights: the wrapper adds no margin of its own
  // (`CommunicationTileNoteBottomTopAbstract.java:139-141`) but widens the `getMaxX` the outer right reads.
  'right-bottom-right-box',
  // The same for two lefts in a box on the right participant.
  'left-bottom-left-box',
  // One right then a `bottom` outermost inside a group: the bottom wrapper is off the `stableMaxX` whitelist.
  'group-right-bottom',
  // Two rights inside nested groups: each frame folds the outer wrapper's `getDrawnMaxX`.
  'nested-group-right-twice',
];

describeAuthoredRows({ title: 'teoz-self-note-stack authored rows', fixtures: FIXTURES, rows: ZERO });
