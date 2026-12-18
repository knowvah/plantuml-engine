# T2: a `/` group with a member over several participants has a footprint

## Context

Java paths are under `~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/`, at the pin `1b659af4e`.

A `/ note` joins the note before it into one `Notes` event (`SequenceDiagram#addNote`), drawn as one `NotesTile`.
A `NotesTile` is never itself the `&` member: `Notes#isParallel` is `AbstractEvent`'s `false`
(`sequencediagram/teoz/NotesTile.java:95-99`). It can still open the run that a later `&` tile joins. Then
`PlayingSpace#ensureDisjoint` (`:238-286`) reads its `getMinX`/`getMaxX`, and `cannotPushApart` is false because the
event is not a `Note` (`:294-297`).

| Read | `NotesTile.java` | Value |
|---|---|---|
| `getUsedWidth` | `:140-145` | the preferred width only; no pre-solve read, unlike `NoteTile` |
| `getX`, `OVER_SEVERAL` | `:165-169` | `middle(posC1, posC2).addFixed(-width / 2)` |
| `getMinX` | `:228-234` | `RealUtils.min` of every member's `getX` |
| `getX2`, `getMaxX` | `:236-246` | `getX + width`; `RealUtils.max` of every member's `getX2` |

There is no `posB1`/`posD2` candidate, unlike `NoteTile#getMinX`/`getMaxX`. `findAnchorLivingSpace` uses the first
member's participant (`PlayingSpace.java:400-404`), which the port's `anchorIndexOf` already does.

After T1, `noteTileFootprint` (`src/diagrams/sequence/sequence-note-width.ts`) still returns `undefined` for a group
holding an `OVER_SEVERAL` member. `placeMembers` already computes each member's `offset` (`-width / 2` for
`OVER_SEVERAL`) and `index2`. The interface is T1's midpoint `Anchor` (see T1's "Interface contracts").

Decision: [D3](../decisions.md#d3-a-notestile-with-an-over_several-member-gets-its-footprint-too-in-its-own-task).

## Read-set

- `NotesTile.java:60-250` and `PlayingSpace.java:294-342,384-411`. Read the method bodies and quote them in comments.
- `src/diagrams/sequence/sequence-note-width.ts:200-318` as T1 left it.
- `tests/unit/sequence/note-over-several-disjoint.test.ts` (T1's).
- `plans/teoz-over-several-push/measurements/fixtures/notes-group-then-right.*`, `notes-group-several-second.*`.

## Steps (TDD)

1. **Red, gate.** Copy the two rows to `tests/fixtures/teoz-over-several-push/`, re-render their oracles with
   `scripts/oracle-render.sh`, and check them byte for byte as in T1. Add them to the gate with a one-line comment
   each. They fail (18 and 20 diffs).
2. **Red, unit.** In `note-over-several-disjoint.test.ts`, assert the `DisjointConstraint` that
   `notes-group-then-right` registers:
   - `highs` = `[M(A, B) + w1/2, C + w2/2]`;
   - `lows` = `[posC(D) - w3]`;
   - no `posB`/`posD` candidate.

   Also render both rows and assert D's lifeline rect at x=387.288. The canvas is 455 wide for `then-right` and 413
   for `several-second`. Run it; it fails.
3. **Green.** In `noteTileFootprint`, a group's members each give one candidate per side:
   `M(offset)`/`M(offset + width)` for an `OVER_SEVERAL` member, and the existing `C` anchors for the rest. Keep T1's
   lone-note branch, with its pre-solve `used` and outer edges, for one member only. Cite the lines above. Update the
   JSDoc.
4. Run the unit file, the gate (23 collected) and `row-diffs.mts` on `measurements/fixtures`: all 22 rows at 0. Then
   the README gates.
5. Commit: `fix(sequence): push a teoz / note group over several clear too`.
   - The body says why: a `NotesTile`'s `getMinX`/`getMaxX` are its members' `getX`/`getX2`
     (`NotesTile.java:228-246`), a midpoint for a member over several, so a `&` tile after the group was never
     pushed clear of it.
   - The footer is `Refs: #268`, then the harness `Co-Authored-By` trailer.

## Interface contracts

Consumes T1's `Anchor` union. Produces nothing for a later task.

## Acceptance criteria

- Given `notes-group-then-right` (`note over A, B` `/ note over C` `& note left of D`), when rendered, then 0 diffs:
  D's rect at x=387.288, width 455. The base gives 18 diffs.
- Given `notes-group-several-second` (the over-several member second), when rendered, then 0 diffs: width 413. The
  base gives 20.
- Given the 20 T1 rows and `tests/fixtures/teoz-3022/`, when rendered, then each stays at 0.
- Given the gate file, when run, then 23 tests collect and pass.

## Quality bar

The four gates plus `format:check` must pass, and 90/90/90 coverage must hold. No `dist/*.d.ts` change. Diff
`npx tsx plans/teoz-over-several-push/measurements/render-hash.mts /tmp/tosp-t2.json` against `/tmp/tosp-base.json`:
only the new `tests/fixtures/teoz-over-several-push/` rows may appear.

Observability: N/A — no new observable operations. Rollback: Reversible (revert the commit).
