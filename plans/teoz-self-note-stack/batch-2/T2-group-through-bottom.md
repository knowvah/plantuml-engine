# T2: a group's clearance and frame through a top/bottom wrapper

## Context

After T1, `group-right-bottom-right` should be the one open row. Planning measured it at 22 diffs on the base and
11 under the prototype (first diff `svg/@viewBox[2]`, 325 against the jar's 361). The same chain with no group,
`right-widebottom-right`, is at 0. The source is a self message, then `note right`, then a wide `note bottom`, then
`note right`, inside `group g`.

The planner's reading, **not measured** (D4): `GroupingTile#stableMaxX` (`GroupingTile.java:554-571`) classifies only
the outermost tile of each event. For `R2(Bottom(R1(loop)))`, that tile is a `CommunicationTileSelfNoteRight`, and
its `getDrawnMaxX` is `Bottom.getDrawnMaxX() + w2` (`CommunicationTileSelfNoteRight.java:176-180`). The bottom wrapper
does not override drawn extents, so `Tile.java:89-91` returns its `getMaxX`. That is
`max(R1.getMaxX(), R1.getMinX() + wBottom)` (`CommunicationTileNoteBottomTopAbstract.java:147-154`). The port's
pre-solve `selfWrapperReach` (`src/diagrams/sequence/sequence-layout-group-clearance.ts:325-336`) is the loop's drawn
extent plus a `total` of the side's note widths, and has no bottom term. The post-solve frame extent
(`sequence-layout-frame-extent.ts:236-289`, `geoSpans`/`geoSpan`) folds each note geo separately, not the outermost wrapper.
When the outermost tile is a `bottom`/`top` wrapper, `stableMaxX` returns nothing (`:570`).

Decisions: [D4](../decisions.md#d4-a-groups-clearance-through-a-topbottom-wrapper-is-in-scope-t2).

## Read-set

- `GroupingTile.java:480-620` (`stableMaxX`, `stableMinX`, and the loops that replay them), and the constructor's
  `max2`/`min2` fold (grep `getDrawnMaxX` in the file).
- `CommunicationTileNoteBottomTopAbstract.java:95-160`, `Tile.java:80-95`.
- `src/diagrams/sequence/sequence-layout-group-clearance.ts:160-340` (`reachesOf`, `wrapperReach`,
  `selfWrapperReach`).
- `src/diagrams/sequence/sequence-layout-frame-extent.ts:140-290`.
- T1's `Chain` drawn extents in `sequence-layout-note.ts` (interface contract in T1).

## Steps

1. **Diagnose first** (`rules/diagnosis.md`). Render `group-right-bottom-right` and list every diff. Instrument which
   reach, pre-solve clearance or post-solve frame extent, gives the wrong number, and compare it to the Java value
   you compute from the jar SVG. Journal the mechanism with `file:line`, the causal chain, and what you ruled out.
   No edit before that entry.
2. If the mechanism is outside the note-on-message wrapper chain, this is D4's consequence: file a `queue:ready`
   issue per the filing rules, keep the row in `measurements/fixtures/` only, journal, and skip to step 6.
3. **Red.** Add the row to `tests/fixtures/teoz-self-note-stack/`. Re-render its oracle with `oracle-render.sh` and
   compare it to the planning copy. Add it to the gate, and add a unit test for the number the diagnosis named. Both
   fail.
4. **Green.** Mirror the outermost-tile rule: the reach of a self message's wrapper chain is the outermost wrapper's
   `getDrawnMaxX`/`getDrawnMinX`, computed through each wrapper's own rule (T1's `Chain`). It is empty when the
   outermost wrapper is not on the whitelist. Prefer one source for that value, so clearance and frame extent read
   the same fold, over a second sum. Do not change how a non-self message is classified.
5. Author push-forward probes for the other branches the change reads: a `top` wrapper between two rights, a
   `bottom` wrapper outermost, and two lefts with a bottom between them, each inside a group. Each joins the gate at
   0 diffs or is measured and journaled.
6. Run the gate, `row-diffs.mts`, `render-hash.mts` (diff against `/tmp/tsn-base.json`), then the README gates.
   Commit: `fix(sequence): read a self note chain through a bottom note in a group`, footer `Refs: #240`, then the
   harness trailer. If step 2 was taken, commit only the journal and the filed issue's link.

## Interface contracts

Consumes T1's `Chain.drawnMinX`/`drawnMaxX`. Produces nothing another task reads.

## Acceptance criteria

- Given `group-right-bottom-right`, when rendered with the gate's options, then 0 diffs. Alternatively, if step 2
  applies, the journal holds the mechanism with `file:line` and the filed issue number.
- Given every T1 gate row, when the gate runs, then each stays at 0.
- Given `render-hash.mts` against the base, then only `tests/fixtures/teoz-self-note-stack/` rows differ.

## Quality bar

The four gates plus `format:check` must pass and 90/90/90 coverage must hold. No `dist/*.d.ts` change.

Observability: N/A — no new observable operations. Rollback: Reversible (revert the commit).
