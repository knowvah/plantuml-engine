# T3: the vertical builder

Decisions: D2, D3. Needs T2's `withBranchInColor`.

## Mechanism

`FtileIfLongVertical.create` colours each diamond-to-branch connection with `thens.get(i).getInColor(arrowColor)`
(`FtileIfLongVertical.java:178-180`). Ours (`conditional-builder-long.ts`, `buildIfLongVertical`, `topDown`) carries only
the first tile's in-link. Two steps are missing: the parens' colour, and the trailing colour of an empty last branch.

## Task

1. Open `FtileIfLongVertical.java:165-205` first.
2. **Red:** extend the T2 unit test with an `elseif (y?) then (-[#red]-> yes)` under `!pragma useVerticalIf true`: the
   second branch's edge is `#F00` and the first one's `#181818`.
3. **Green:** pass each `then`/`elseif` tile through `withBranchInColor`, with `trailing` for the last branch only (D2).
   - `tile2` (the `else` body) stays as it is: `ConnectionLastElse` takes `topInColor` (`:200`), not the branch.
   - The trailing arrow's **label** stays dropped, as the function's doc comment says.
4. Move `v-elseif`, `v-elseif-first-arrow` and `v-elseif-empty-trailing` to `ZERO`, and drop `pending` from
   `v-elseif-unknown`.
5. Run the measurer: `rows 35 zero 33 jarError 1 neutral 1 invalid 0 oursError 0`. Run `render-hash.mts`.
6. Commit: `fix(activity): colour vertical elseif branches from their parens`, footer `Refs: #230`.

## Read-set

- `src/diagrams/activity/layout/conditional-builder-long.ts:200-231`
- `src/diagrams/activity/layout/walk-if-long-vertical.ts:225-243` (not changed)

## Acceptance

- Given the three vertical rows, when rendered, then each is at 0 diffs.
- Given an empty `elseif` closed by another `elseif`, then its trailing colour is not drawn (`v-elseif-empty-mid`).
- Given `else (-[#red]-> no)` in a vertical chain, then no red is drawn (`v-else`).
- Given `v-elseif-unknown`, then we draw, with `#D3D3D3`.

Observability: N/A, no new observable operations. Rollback: Reversible.
