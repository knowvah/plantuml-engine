# Decisions

**D1. One function ports `Branch#getInColor`, and the three builders share it.**

- _Context:_ upstream's method has three answers in order (`Branch.java:163-175`): an empty branch gives its out-link
  colour; otherwise the parens' arrow colour (`labelPositive`) when there is one; otherwise the first tile's in-link
  colour. Ours splits it: `withEmptyBranchInColor` (`tile-layout-inlabel.ts:165`), `withPositiveColor`
  (`conditional-builder-long.ts:132`), and the tile's own `inLabel`. Only the horizontal builder runs all three. These
  two lines are on the base, `4785583f6`.
- _Decision:_ add `withBranchInColor(tile, body, trailing, labelColor)` to `conditional-builder-arrows.ts`:
  - empty body: `withEmptyBranchInColor(tile, trailing)`, and `labelColor` is ignored;
  - otherwise, with a `labelColor`: the tile's `inLabel` with its `color` replaced, its `label` kept;
  - otherwise: the tile unchanged.

  Move the horizontal builder and `toBranchTile` onto it, and delete `withPositiveColor`.
- _Consequences:_ `applyInColor` and every walker stay as they are: the tile's `inLabel.color` is already what they read.
  `conditional-builder.ts` is at 494 lines on the base (495 after T2) against a hook cap of 500, which is why the function
  lives in the sibling.

**D2. An empty branch closed by `elseif` gets no trailing colour.** `setInlinkRendering` runs only on the branch that
`else` or `endif` closes (`InstructionIf.java:172,197`); `elseIf` sets `special` alone (`:183`). So the caller passes
`trailing` only for the last `then`/`elseif` branch, and for the `else` branch. `ewc-v-elseif-empty-mid` guards it.

**D3. The vertical builder is in scope.** #230 lists `FtileIfLongVertical.java:178` as a reader of the same method, and
asks for "any other builder that colours a branch connection". Its `else` connection is not one: `ConnectionLastElse`
takes `topInColor` (`:200`), so an `else` colour is dropped by the jar too. `ewc-v-else` guards it.

**D4. `createDown` does not change.** `FtileIfDown` never sees a `Branch`: `ConnectionIn` takes
`thenBlock.getInLinkRendering()` (`FtileIfDown.java:135`), and the side connection takes the `elseColor` argument
(`:125,141-155`), which `createDown` fills with the side branch's `getOut()` (`ConditionalBuilder.java:179,183,190`).
`Branch#getOut` never reads `labelPositive` (`Branch.java:150-161`). The jar drops the `else` colour there, so we do too. The four `ewc-down-*` rows guard it.

**D5. Three separable findings are filed, not fixed.** Each was measured without any arrow colour or outside
`getInColor`. Sources and oracles are in `measurements/separable/`.

| Id | Finding | Evidence |
|---|---|---|
| S1 | Empty parens, `else ()`, `else (->)` or `then ()`: the jar draws a blank `<text>` label, we draw none | `ctl-else-parens` 8 diffs. `else (-[#red]->)` keeps the same 8 after the colour lands |
| S2 | `skinparam conditionStyle emptyDiamond`: the jar ignores it and keeps the hexagon, we draw the empty diamond | `ctl-empty-diamond` 81 diffs. `ConditionStyle#fromString` (`ConditionStyle.java:45-64`) reads that style as `Diamond` or `EMPTY_DIAMOND`, with its underscore. `emptyDiamond` is neither, nor `InsideDiamond`, `Foo1`, `Inside` or another enum name, so it answers `null`; ours accepts `emptydiamond` (`skinparam-key-handlers-table-c.ts:43`) |
| S3 | `useVerticalIf`: the coloured arrow before the `if` also colours the last-else connection in the jar | `v-top-in` 5 diffs, `topInColor` at `FtileIfLongVertical.java:195-200`; `connectionLastElse` (`walk-if-long-vertical.ts`) sets no colour |

_Amended 2026-12-13 (T1), filed as #353 (S1), #354 (S2), #355 (S3):_ S1's "or `then ()`" holds for `elseif` only
(`CommandElseIf2`'s `WHEN` is `(.*?)`). On the first `if` the group is `(.+?)` (`CommandIf2.java:89`), so the jar's
condition becomes `x?) then (`. That is a fourth finding, S4, with the same cause in `while` and `repeat while`: filed as
#356. The decision stands: file, do not fix. Probes for its five forms: `then-empty`, `is-empty-then` (37 diffs each),
`while-is-empty` (33), `repeat-empty` (7) and `endwhile-empty` (the jar draws `Syntax Error?`).

**D6. Byte hashes stand in for the every-engine survey.** Only the activity engine's `if` builders change, and
`render-hash.mts` covers every activity row in the corpus and the fixtures, which is stricter than a verdict. T4 still
runs the activity survey, whose JSON must not change.

## Operational readiness

- **Observability:** N/A. No operation is added.
- **Rollback:** Reversible. Revert the squash commit.
- **Scale, on-call:** N/A, a pure render path with no new loop.
- **Backwards compatibility:** no API, AST or option changes. Affected drawings move to the jar's.

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #230 --branch feature/parity-queue` on 2026-12-13.

- **Plannable, not parked:** `queue:ready`, no `needs-ruling`, and the jar's output defines done.
- **D1:** rejected a third copy in `toBranchTile`, which repeats the split that caused this issue. Rejected colouring
  at the walker (`applyInColor(out, tile, labelColor)`), because the walkers have no branch body and would have to
  re-derive emptiness. Evidence: the prototype reached 0 diffs on every two-branch row without touching a walker.
- **D3:** rejected fixing only the two-branch path and filing the vertical one. It is the same Java method, and the
  repository files one issue per upstream mechanism. Evidence: 3 vertical rows went from 4, 4 and 5 diffs to 0.
- **D4:** rejected colouring the `down` connections. Evidence: four rows at 0 diffs today.
- **D5:** rejected widening the mission to S1 to S3. None of them is `getInColor`.
- **D6:** rejected the every-engine survey of about 16 minutes. Evidence: 2 of 1009 hashes moved.
- **Gate location:** rejected adding the rows to `unresolved-colour`. Its subject is colours that do not parse, and 34
  of the 35 do. Rejected capturing them as corpus rows, which trips the routing and refusal gates.
- **Blast radius, decomposition and stop conditions:** as the README and the batch overviews state them.
