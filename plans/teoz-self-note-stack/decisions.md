# Decisions — teoz-self-note-stack (tsn)

## Auto-confirmed (unattended)

Planned unattended on 2026-12-15 from issue #240. Each decision took the planner's recommendation; the rejected
options and the evidence are recorded so the maintainer can audit them.

### D1. A self note reads the wrapper chain: anchor, drawn extent and margin come from the tile it wraps

**Question.** How does the port mirror `be41235dc` (#2939, an ancestor of the pin `1b659af4e`, `oracle/pin.json`)?
Each `CommunicationTileSelfNote*` reads the tile it wraps, and `TileBuilder.java:102-121` makes that tile the
previous note's wrapper.

- `CommunicationTileSelfNoteRight#getNotePosition` is `tile.getMaxX()` (`:111-113`), and its `getMaxX` is that plus
  the note width (`:160-164`). `getDrawnMaxX` is `tile.getDrawnMaxX() + width` (`:176-180`), and
  `ensureOwnBoxClearsNote` reads its own `getMaxX` (`:148-153`).
- `CommunicationTileSelfNoteLeft#getNotePosition` is `tile.getMinX() - width` (`:111-116`), and `getMinX` is that
  position (`:163-165`). `getDrawnMinX` is `tile.getDrawnMinX() - width` (`:176-180`). `ensureOwnBoxClearsNote`
  (`:155-160`) reads its own `getMinX`.

- **A (taken).** `layoutNotesOnMessage` (`sequence-layout-note.ts:417-435`) already folds a `Chain` with the wrapped
  tile's `minX`/`maxX`, and `messageExtent` seeds it with the bare loop's `selfMinX`/`selfMaxX`. Pass that chain to
  `noteAnchor`, so a self `right` note starts at `chain.maxX` and a `left` note ends at `chain.minX`. Carry
  `drawnMinX`/`drawnMaxX` on the `Chain`, seeded from `selfDrawnSpan` (`sequence-layout-frame-extent.ts:184`). Each
  self wrapper then moves its side by the note width. In `ensureOwnBoxClearsSelf` (`sequence-tile-margins.ts:130-146`),
  accumulate a running min/max per side, so each note's margin reads its own wrapper's extent. This is the same
  data flow as upstream: each wrapper reads the one inside it.
- **B (rejected).** Sum the widths of the earlier same-side notes inside `noteAnchor`, as `resolveGroup` does for a
  `/ note` group (`NotesTile.getStackingOffset`, `NotesTile.java:180-190`). That is a different upstream mechanism.
  It would also be wrong after a `bottom`/`top` wrapper, whose `getMaxX` is `max(tile.getMaxX(), tile.getMinX() +
  width)` (`CommunicationTileNoteBottomTopAbstract.java:147-154`), not a sum.
- **C (rejected).** Restructure the note handling into one class per wrapper. The port already mirrors the chain as
  a fold, `Chain` is the seam the top/bottom wrappers use, and CLAUDE.md forbids refactoring while porting.

**Evidence.** A reverted planning prototype of A (about 20 lines over the three files) took 17 of the 18 rows to 0 diffs,
including `right-twice-box` and `left-twice-box` (margins) and `right-twice-group` (drawn extents). It moved none of
the 786 `render-hash.mts` rows and left 3,928 tests green across `tests/unit/sequence` and the sequence ratchets
(journal row 0).

**Consequences.** `noteAnchor` gains a parameter for the wrapped tile's extent. Its only caller is `wrapSide`. Write
the drawn-extent fold so a `top`/`bottom` wrapper resets it as `Tile.java:85-91` does (D4).

### D2. The rows are held in a new all-zero authored gate

- **A (taken).** `tests/fixtures/teoz-self-note-stack/<row>.puml` + `<row>.svg` (jar, `scripts/oracle-render.sh`),
  gated by `tests/oracle/svg-conformance/teoz-self-note-stack.authored.test.ts` through `describeAuthoredRows`
  (`tests/helpers/authored-rows.ts:30`). The five upstream rows keep upstream's file names (`T37.01-…` to `T37.05-…`)
  without the YAML header, as `tests/fixtures/teoz-3022/` did.
- **B (rejected).** A unit test with `compareSvg` per row (`tests/unit/sequence/teoz-3022-note-over-several.test.ts`).
  It does not check rows on disk or SVG comments, and the all-zero helper exists for this.
- **C (rejected).** Promote the rows into `oracle/goldens/svg-sequence/ratchet.json`, which holds corpus rows, not
  authored ones.

**Rows (18).** Upstream: `T37.01` to `T37.05`. From the issue: `issue-right-twice`, `issue-left-twice`. Authored:
`right-three`, `left-twice-reverse` (`B <- B`), `right-twice-box`, `left-twice-box` (margins),
`right-twice-activation`, `right-twice-group` (drawn extent into the frame), `right-bottom-right`,
`right-widebottom-right` (a `bottom` wrapper between two rights), `group-left-twice-reverse`,
`group-right-left-right`, and `group-right-bottom-right` (T2). T1 adds the first 17. T2 adds the last.

### D3. No pinned golden or corpus verdict is expected to move

**Evidence.** `measurements/render-hash.mts` hashes every corpus, fixture and golden `.puml` that has a
`note left|right` on a message: 786 rows on the base. The prototype moved 0 of them, so no existing row stacks two
same-side notes on a self message. T0 and T3 re-prove this on the real change. A moved hash is measured, not assumed:
an improvement is kept and journaled, and a lost conformant row is stop 1.

### D4. A group's clearance through a `top`/`bottom` wrapper is in scope (T2)

**Question.** The prototype leaves `group-right-bottom-right` at 11 diffs (22 on the base). The same chain outside a
group is 0 (`right-widebottom-right`). Is the residual this mission's?

- **A (taken).** Yes: it is the same wrapper chain, read by a group. `GroupingTile#stableMaxX`
  (`GroupingTile.java:554-571`) classifies only the outermost tile. A `CommunicationTileSelfNoteRight` answers
  `getDrawnMaxX()`, which is its inner `bottom` wrapper's `getDrawnMaxX()` plus its width. The bottom wrapper
  overrides nothing, so the default returns its `getMaxX()` (`Tile.java:85-91`): `max(tile.getMaxX(), tile.getMinX() + width)`
  (`CommunicationTileNoteBottomTopAbstract.java:147-154`). The port's `selfWrapperReach`
  (`sequence-layout-group-clearance.ts:325-336`) adds a `total` of note widths to the loop's drawn extent, and the
  bottom wrapper is not in that total. This is the planner's reading, not measured: T2 states the mechanism before
  any edit.
- **B (rejected).** Leave the row out of the gate and file it. The issue's mechanism (`TileBuilder.java:102-121`,
  the issue cites `:102-112`: it wraps the wrapped tile) is what the row exercises, and CLAUDE.md says the long tail is the deliverable.

**Consequences.** If T2's measurement shows the residual comes from outside the note-on-message wrappers, that is
the README's "separate mechanism" case: file it, and keep the row measured in `measurements/fixtures/` out of the gate.
