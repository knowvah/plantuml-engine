# T1: a self note reads the tile it wraps

## Context

Since upstream `be41235dc` (#2939, in the pin), `TileBuilder.buildOne` (`teoz/TileBuilder.java:102-121`) folds every
note on a message around the tile built so far: `result = new CommunicationTileSelfNoteRight(result, …)`. The self
wrappers read that `tile`, which is the earlier note's wrapper once there are two notes
(paths under `~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/sequencediagram/teoz/`):

| Read | Right (`CommunicationTileSelfNoteRight.java`) | Left (`CommunicationTileSelfNoteLeft.java`) |
|---|---|---|
| note position | `tile.getMaxX()` (`:111-113`) | `tile.getMinX() - width` (`:111-116`) |
| layout extent | `getMaxX = position + width` (`:160-164`), `getMinX = tile.getMinX()` | `getMinX = position` (`:163-165`), `getMaxX = tile.getMaxX()` |
| drawn extent | `getDrawnMaxX = tile.getDrawnMaxX() + width` (`:176-180`) | `getDrawnMinX = tile.getDrawnMinX() - width` (`:176-180`) |
| box margin | `ensureOwnBoxClearsNote`: own `getMaxX - posD` (`:148-153`) | own `posB - getMinX` (`:155-160`) |

The port reads the bare loop for all four, so the second note sits on the first:
- `noteAnchor`, `src/diagrams/sequence/sequence-note-anchor.ts:106-110`: `selfMinX`/`selfMaxX`.
- `setSelfNoteDrawnMaxX`/`MinX`, `sequence-layout-note.ts:360-374`: `selfDrawnSpan` plus one width.
- `ensureOwnBoxClearsSelf`, `sequence-tile-margins.ts:141-145`: the loop's `minX`/`maxX` plus one width.

The fold itself already exists: `layoutNotesOnMessage` (`sequence-layout-note.ts:417-435`) threads a `Chain`
(`:271-277`) whose `minX`/`maxX` are the wrapped tile's, seeded by `messageExtent` (for a self message
`selfMinX`/`selfMaxX`, `sequence-note-anchor.ts:122-138`).

Decisions: [D1](../decisions.md#d1-a-self-note-reads-the-wrapper-chain-anchor-drawn-extent-and-margin-come-from-the-tile-it-wraps),
[D2](../decisions.md#d2-the-rows-are-held-in-a-new-all-zero-authored-gate).

## Read-set

- The Java above: `CommunicationTileSelfNoteRight.java:36-200`, `CommunicationTileSelfNoteLeft.java:60-210`,
  `TileBuilder.java:86-122`, `CommunicationTileNoteBottomTopAbstract.java:140-160`, `Tile.java:80-95`. Read the
  method bodies; quote them in comments.
- `src/diagrams/sequence/sequence-note-anchor.ts` (whole file, 138 lines).
- `src/diagrams/sequence/sequence-layout-note.ts:260-435`.
- `src/diagrams/sequence/sequence-tile-margins.ts:110-146`.
- `src/diagrams/sequence/sequence-layout-frame-extent.ts:176-195` (`selfDrawnSpan`).
- Existing tests to keep green and mirror: `tests/unit/sequence/self-note-left.test.ts`,
  `tests/unit/sequence/note-tiles-t2c.test.ts:95-140`, `tests/unit/sequence/group-leaf-notes.test.ts:30-60`,
  `tests/unit/sequence/sequence-tile-margins.test.ts`.
- `tests/helpers/authored-rows.ts`, `tests/oracle/svg-conformance/svg-sprite-text-fill.authored.test.ts` (a gate to
  mirror).
- `plans/teoz-self-note-stack/measurements/fixtures/` (18 rows with planning jar SVGs).

## Steps (TDD)

1. **Red, gate.** Copy the 17 rows other than `group-right-bottom-right` from `measurements/fixtures/` to
   `tests/fixtures/teoz-self-note-stack/`. Re-render their oracles with `scripts/oracle-render.sh <abs
   tests/fixtures/teoz-self-note-stack> <the 17 .puml>` and confirm each matches the planning copy byte for byte.
   Journal it; if one differs, the new render wins and the difference is journaled. Delete any `svek-N.dot` it
   leaves. Write `tests/oracle/svg-conformance/teoz-self-note-stack.authored.test.ts`. Give it a header comment in the
   form of its neighbours (issue #240, `be41235dc`, `TileBuilder.java:102-121`, the self-wrapper lines above), then
   call `describeAuthoredRows` with the 17 rows, a one-line comment per row on what it covers. Run it: the three
   already-0 rows and rows-on-disk pass, and the other 14 fail. If a row fails on comments, read `svg-comments.ts`
   and fix the cause; do not drop the row.
2. **Red, unit.** Create `tests/unit/sequence/self-note-stack.test.ts` (render + read geometry, in the style of
   `self-note-left.test.ts`). Test that two `right` notes start at `loopMax` and `loopMax + w1`, and two `left` notes
   end at `loopMin` and `loopMin - w1`. Test a group frame that folds the outer wrapper's drawn max. In
   `sequence-tile-margins.test.ts`, add a box margin that grows by both widths. Assert exact numbers taken from the
   jar SVGs, not "greater than". Run them; they fail.
3. **Green.** For each consumer, the change mirrors the Java line in the table above:
   - `noteAnchor` takes the wrapped tile's extent (`{ minX, maxX }`, the `Chain`'s) and anchors a self note on it.
     Update its JSDoc and `selfMaxX`'s mention of the note.
   - `Chain` carries `drawnMinX`/`drawnMaxX`, seeded in `layoutNotesOnMessage` from `selfDrawnSpan` for a self
     message. `wrapSide` sets the geo's `drawnMaxX`/`drawnMinX` from the chain and returns the moved side. A
     `bottom`/`top` wrapper (`wrapTopBottom`) resets the drawn extent to its own `minX`/`maxX`, the `Tile.java:85-91`
     default, because `CommunicationTileNoteBottomTopAbstract` does not override it. This is D4's input to T2.
     Fold `setSelfNoteDrawnMaxX`/`MinX` into this rather than keeping two paths.
   - `ensureOwnBoxClearsSelf` keeps a running min/max, so each note's margin reads its own wrapper's extent.
   Every changed line carries its upstream `file:line`. No new export.
4. Run the unit files, the gate (18 collected: rows-on-disk + 17) and `row-diffs.mts` on `measurements/fixtures`:
   all 17 rows at 0, `group-right-bottom-right` at most 11. Then the README gates.
5. Commit: `fix(sequence): stack two notes on one side of a self message outward`. The body says why: since
   `be41235dc` each self note wrapper anchors on the tile it wraps. The footer is `Refs: #240`, then the harness
   `Co-Authored-By` trailer.

## Interface contracts

Produced for T2: `Chain` (module-private in `sequence-layout-note.ts`) gains
`{ drawnMinX: number; drawnMaxX: number }`, always set. Each wrapper's value is its `getDrawnMinX`/`getDrawnMaxX`:
the self wrappers per the table, a `bottom`/`top` wrapper its own `minX`/`maxX`, and a non-self `left`/`right`
wrapper its `minX`/`maxX` (no override upstream). `noteAnchor(owner, note, position, ctx, inner)` with
`inner: { readonly minX: number; readonly maxX: number }`.

## Acceptance criteria

- Given `issue-right-twice`, when rendered with the gate's options, then 0 diffs, with the second note at the jar's
  x=128.563 and the canvas 207 wide.
- Given `T37.02-self-note-left-twice` and `issue-left-twice`, when rendered, then 0 diffs each (30 and 38 on the base).
- Given `right-twice-box` and `left-twice-box`, when rendered, then 0 diffs: the box encloses both notes.
- Given `T37.01`, `T37.03` and `T37.05`, when rendered, then each stays at 0.
- Given the gate file, when run, then 18 tests collect and pass.

## Quality bar

The four gates plus `format:check` must pass, and 90/90/90 coverage must hold. No `dist/*.d.ts` change (compare with
`/tmp/tsn-base-dts/`). `npx tsx plans/teoz-self-note-stack/measurements/render-hash.mts /tmp/tsn-t1.json` diffed against
`/tmp/tsn-base.json` moves only the new `tests/fixtures/teoz-self-note-stack/` rows.

Observability: N/A — no new observable operations. Rollback: Reversible (revert the commit).
