# T2: one `Branch#getInColor`, and the two-branch `if`

Decisions: D1, D2, D4.

## Mechanism

`CommandElse3.java:107` builds the parens' rainbow, and `InstructionIf.switchToElse2` (`InstructionIf.java:166-176`)
makes it the else `Branch`'s `labelPositive` (`:173`). `FtileIfWithLinks.ConnectionHorizontalThenVertical` draws the
connection with `branch.getInColor(arrowColor)` (`FtileIfWithLinks.java:97`). Ours parses the colour into
`ActivityIf.elseLabelColor`, but `buildIfWithLinks` (`conditional-builder.ts:279-280`) never passes it on.
`CommandIf2`'s `then (...)` is text only (`CommandIf2.java:89,160`), so the then branch passes no colour; the
`then-color` row guards it.

## Task

1. Open `Branch.java:163-175`, `InstructionIf.java:166-198` and `FtileIfWithLinks.java:88-119` first.
2. **Red:** `tests/unit/activity/ewc-branch-in-colour.test.ts`.
   - The function: an empty body with a trailing colour gives that colour and ignores the parens' one; an empty body
     with no trailing colour gives none; a body gives the parens' colour over the tile's own and keeps the tile's label;
     without a parens colour the tile's own stays.
   - The drawing: for `else (-[#red]-> no)` on two branches, the else edge is `#F00` and the then edge `#181818`.
3. **Green:** add the function (D1) with `@see` `Branch.java:163-175`. In `buildIfLongHorizontal` and `toBranchTile`,
   replace the split logic with it. Delete `withPositiveColor`. Correct the comments that describe the old split.
4. Move the rows:
   - in the new gate, 18 two-branch rows go to `ZERO`; `no-label` stays `OPEN` at 8 and now names S1's issue;
   - in `unresolved-colour`, `act-else-when-valid` goes to `ZERO` and `act-else-when` to `NEUTRAL` with
     `jar: NO_SUCH_COLOR`. `OPEN` becomes empty: keep its type and the loop, as before 2026-11-22.
5. `npm run catalog`. Run the measurer, and `render-hash.mts` against the base: only the two `act-else-when*` rows and
   the new fixtures differ.
6. Commit: `fix(activity): colour a two-branch else from its parens arrow`, footer `Refs: #230`.

## Interface output (T3)

`withBranchInColor(tile, body, trailing, labelColor)` returns the same tile type. `trailing` is `undefined` for a branch
that `elseif` closes.

## Read-set

- `src/diagrams/activity/layout/conditional-builder.ts:208-291`
- `src/diagrams/activity/layout/conditional-builder-long.ts:118-160`
- `src/diagrams/activity/layout/tile-layout-inlabel.ts:135-182`
- `src/diagrams/activity/layout/walk-if-with-links.ts:251-274` (not changed)

## Acceptance

- Given `else (-[#red]-> no)` with a body, when rendered, then the 18 two-branch rows are at 0 diffs.
- Given `else (-[#red]-> no)` followed by `-[#blue]->`, then the connection is red (`first-arrow`).
- Given two empty branches, then the parens' colour is not drawn (`both-empty`, `both-empty-trailing`).
- Given `act-else-when` (`#zzblue`), then we draw, with `#D3D3D3` and no invalid colour.
- Given the horizontal `elseif` rows (`h-elseif`, `takupu-75-xego596`, `renefi-68-safo849`), then their bytes are the
  same as on the base.

Observability: N/A, no new observable operations. Rollback: Reversible.
