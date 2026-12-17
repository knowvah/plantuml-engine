# T1: a lone note over several participants is pushed apart from its `&` neighbour

## Context

Java paths are under `~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/`, at the pin `1b659af4e`.

`PlayingSpace#addParallelSiblingDisjointConstraints` (`sequencediagram/teoz/PlayingSpace.java:194-207`) calls
`ensureDisjoint(other, tile)` for every earlier tile of a `&` run. `ensureDisjoint` (`:238-286`) skips the pair on a
shared anchor (`:263-264`) or when `cannotPushApart` holds (`:280-281`). Otherwise it calls
`bMin.ensureBiggerThan(aMax)`. For a lone `NoteTile` at `NotePosition.OVER_SEVERAL`:

| Read | `NoteTile.java` | Value |
|---|---|---|
| `getUsedWidth` | `:176-188` | `max(preferred, ls2.posD.current - ls1.posB.current)`, read at the call |
| `getX` | `:191-209` (`:199-203`) | `RealUtils.middle(ls1.posC, ls2.posC).addFixed(-used / 2)` |
| `getMinX` | `:315-322` | `RealUtils.min(getX, ls1.posB)` |
| `getMaxX` | `:325-332` | `RealUtils.max(getX + used, ls2.posD)` |

- `ls1`/`ls2` are the participants in written order.
- `RealMin#ensureBiggerThan` binds every candidate (`real/RealMin.java:77-81`). So when the note is the right tile,
  `lows` holds both the midpoint and `posB1`.
- `RealMiddle2#ensureBiggerThan` (`real/RealMiddle2.java:66-68`) puts one force on the middle, and a push splits
  between the two ends (`:71-74`).
- There is one compile (`SequenceDiagramFileMakerTeoz.java:115-116`) and `RealImpl#addAtLeast` creates at
  `current + delta` (`real/RealImpl.java:56-60`). So `used` reads the heads laid end to end.

The port:
- `noteTileFootprint` (`src/diagrams/sequence/sequence-note-width.ts:258-270`) returns `undefined` when any member
  `isSeveral`, so `tileFootprint` (`sequence-layout-parallel-disjoint.ts:343-350`) yields `UNREACHABLE` and
  `disjoint` (`:396-405`) registers nothing.
- `Anchor` (`sequence-layout-participant-constraints.ts:68-72`) has no midpoint.
- `anchorReal` (`sequence-real-force.ts:164-169`) resolves `B`/`C`/`D` only.
- `scanMessageLabels` (`sequence-layout-participant-constraints.ts:175-188`) runs before `computeParticipantWidths`
  (`sequence-layout-participants.ts:70-111`), so the scan has no head widths.

Decisions: [D1](../decisions.md#d1-a-midpoint-is-a-new-anchor-variant-resolved-by-realmiddle2),
[D2](../decisions.md#d2-the-pre-solve-getusedwidth-reads-the-heads-laid-end-to-end-carried-on-the-scan),
[D4](../decisions.md#d4-the-rows-are-held-in-a-new-all-zero-authored-gate).

## Read-set

- The Java above: read the method bodies and quote them in comments. Also `PlayingSpace.java:238-342`,
  `NoteTile.java:170-335`, `real/RealMiddle2.java`, `real/RealMin.java:60-90`, `real/RealUtils.java:55-80`.
- `src/diagrams/sequence/sequence-note-width.ts:200-318`.
- `src/diagrams/sequence/sequence-layout-parallel-disjoint.ts` (whole file, 501 lines; near the 500-line cap, so a
  net addition needs a split, as `sequence-layout-self-reach.ts` was split off).
- `src/diagrams/sequence/sequence-real-force.ts:155-244`, `src/diagrams/sequence/sequence-real-line.ts:255-290,
  440-460`.
- `src/diagrams/sequence/sequence-layout-participant-constraints.ts:60-190`.
- `src/diagrams/sequence/sequence-layout-participants.ts:60-130`.
- `src/diagrams/sequence/sequence-tile-margins.ts:1-60,80-105,195-213` (`severalNote`, `Row.posB`).
- Tests to keep green and mirror: `tests/unit/sequence/participant-row-forces.test.ts`,
  `tests/unit/sequence/teoz-3022-note-over-several.test.ts`, `tests/unit/sequence/note-width.test.ts`.
- `tests/helpers/authored-rows.ts`, `tests/oracle/svg-conformance/teoz-self-note-stack.authored.test.ts` (the gate to
  mirror).
- `plans/teoz-over-several-push/measurements/fixtures/` (the 22 rows with planning jar SVGs).

## Steps (TDD)

1. **Red, gate.**
   - Copy the 20 T1 rows (every row except `notes-group-then-right` and `notes-group-several-second`) from
     `measurements/fixtures/` to `tests/fixtures/teoz-over-several-push/`.
   - Re-render their oracles with `scripts/oracle-render.sh <abs tests/fixtures/teoz-over-several-push> <the 20 .puml>`
     and confirm each matches the planning copy byte for byte. Journal it. If one differs, the new render wins and
     the difference is journaled. Delete any `svek-N.dot` it leaves.
   - Write `tests/oracle/svg-conformance/teoz-over-several-push.authored.test.ts`. Give it a header comment in the
     form of its neighbours, citing issue #268, `PlayingSpace.java:238-311` and the `NoteTile` lines above. Then call
     `describeAuthoredRows` with the 20 rows, with a one-line comment per row on what it covers.
   - Run it. The rows-on-disk test and the 6 rows at 0 on the base pass, and the other 14 fail. If a row fails on
     comments, read `svg-comments.ts` and fix the cause; do not drop the row.
2. **Red, unit.**
   - In `participant-row-forces.test.ts`, add a `solveParticipantRow` case with a `DisjointConstraint` whose `lows`
     hold a midpoint anchor. Assert that the push splits between the two centres (`RealMiddle2.java:71-74`), with
     exact numbers.
   - Create `tests/unit/sequence/note-over-several-disjoint.test.ts`. Through `scanMessageLabels`, assert the
     `DisjointConstraint` the issue repro registers: `highs` = `[middle(A, B) + used/2, posD(B)]`, `lows` =
     `[posC(C) - width]`, with `used` the pre-solve `max(preferred, wA + wB)`. Also assert the reversed-order case's
     `used` = preferred.
   - Then render the repro and assert the jar's lifeline rects: A x=18.181, B 51.544, C 249.981, width 276.
   - Run them; they fail.
3. **Green.**
   - `Anchor` becomes the union of D1. `anchorReal` resolves `'M'` with `middle(posC(index), posC(index2))`
     (`sequence-real-line.ts#middle`), plus the offset. `leastOf` states, by type or a quoted contract, why no `'M'`
     reaches it.
   - Add one pure helper for the pre-solve `posB` (`Σ widths[<i]`). The `Scan` carries it. `scanMessageLabels` takes
     the head widths. `computeParticipantLayout` measures the widths first (check that `computeParticipantWidths`
     reads nothing the scan writes). `addTileMargins` uses the same helper for `Row.posB`.
   - `noteTileFootprint` for a ONE-member tile that `isSeveral`: `used = max(noteComponentWidth, posD2 - posB1)`,
     then `mins = [M(-used/2), B(ls1)]` and `maxs = [M(+used/2), D(ls2)]`. A multi-member tile with an
     `OVER_SEVERAL` member still returns `undefined` in T1; that is T2.
   - Update the JSDoc of `noteTileFootprint`, `Anchor` and `otherChild` where it now misstates the reach.
   - Every changed line carries its upstream `file:line`.
4. Run the unit files, the gate (21 collected: rows-on-disk + 20) and `row-diffs.mts` on `measurements/fixtures`:
   all 20 T1 rows at 0, and the two T2 rows unchanged (18 and 20). Run
   `npx vitest run tests/unit/sequence/teoz-3022-note-over-several.test.ts --coverage.enabled=false`: both at 0.
   Then the README gates.
5. Commit: `fix(sequence): push a teoz note over several clear of its & neighbour`.
   - The body says why: `noteTileFootprint` had no midpoint anchor, so `ensureDisjoint` (`PlayingSpace.java:238-286`)
     registered nothing for the pair. `NoteTile#getMinX`/`getMaxX` (`:315-332`) span the midpoint and the two
     outer edges, with a pre-solve used width.
   - The footer is `Refs: #268`, then the harness `Co-Authored-By` trailer.

## Interface contracts

Produced for T2:

```ts
type Anchor =
  | { readonly index: number; readonly offset: number; readonly at: 'B' | 'C' | 'D' }
  | { readonly index: number; readonly index2: number; readonly offset: number; readonly at: 'M' };
// 'M' = middle(posC(index), posC(index2)) + offset; index/index2 in written order (ls1, ls2).
```

The `Scan` carries the pre-solve `posB: readonly number[]` (one entry per sorted participant, `posB[0] = 0`). The
name is yours: record it in the journal for T2.

## Acceptance criteria

- Given `issue-over-left-of`, when rendered with the gate's options, then 0 diffs: width 276, lifeline rects A
  x=18.181, B 51.544, C 249.981. The base gives 45 diffs.
- Given `over-reversed-left-of` (`note over B, A`), when rendered, then 0 diffs at width 266, C rect x=240.369: the
  used width falls back to the preferred width because `posD(A) - posB(B) < 0`.
- Given `right-of-then-over`, where the over-several note is the right tile, when rendered, then 0 diffs: B at
  x=216.619 and C at 250.375, both ends pushed through the `RealMin`/`RealMiddle2`.
- Given `tests/fixtures/teoz-3022/` and the five control rows, when rendered, then each stays at 0.
- Given the gate file, when run, then 21 tests collect and pass.

## Quality bar

The four gates plus `format:check` must pass, and 90/90/90 coverage must hold. No `dist/*.d.ts` change (compare with
`/tmp/tosp-base-dts/`). Diff
`npx tsx plans/teoz-over-several-push/measurements/render-hash.mts /tmp/tosp-t1.json` against `/tmp/tosp-base.json`:
only the new `tests/fixtures/teoz-over-several-push/` rows may appear.

Observability: N/A — no new observable operations. Rollback: Reversible (revert the commit).
