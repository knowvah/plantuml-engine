# teoz-self-note-stack (tsn)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #240 (2026-11-23 upstream parity audit). Planned unattended on 2026-12-15 at
`feature/parity-queue` `5377bcce5`.

## Objective

Two notes on the same side of a self message overlap here, and the jar stacks them outward. `TileBuilder.buildOne`
(`teoz/TileBuilder.java:102-121`) wraps the tile it has so far once for each note. `CommunicationTileSelfNoteRight`
then places its note at `tile.getMaxX()` (`:111-113`), the wrapper before it. `CommunicationTileSelfNoteLeft`
ends its note at `tile.getMinX()` (`:111-116`). Upstream `be41235dc` (#2939, in the pin `1b659af4e`) made both accept any `Tile`.
The port's `noteAnchor` (`src/diagrams/sequence/sequence-note-anchor.ts:106-110`) anchors every self note at the bare
loop's `selfMinX`/`selfMaxX`. The drawn extents (`sequence-layout-note.ts:358-374`) and the box margins
(`sequence-tile-margins.ts:141-145`) also measure each note from the bare loop. This mission makes the port read the
wrapper chain the way the jar does (D1), and holds 18 rows in a new all-zero gate (D2).

**Done when**
- [x] Both repros in the issue (`issue-right-twice`, `issue-left-twice`) and upstream's `group2937` fixtures render
      at 0 diffs against the jar.
- [x] All 18 rows in `measurements/fixtures/` are in `tests/fixtures/teoz-self-note-stack/`, held at 0 diffs by
      `teoz-self-note-stack.authored.test.ts`.
- [x] No conformant row or pinned golden is lost (render-hash diff, survey verdicts).

## Starting state, measured 2026-12-15 on `5377bcce5`

| Rows | Diffs on base | Planning prototype |
|---|---|---|
| `T37.01` left-then-right, `T37.03` right-then-left, `T37.05` two participants | 0 each | 0 |
| `T37.04` right-twice, `issue-right-twice`, `right-twice-activation`, `right-twice-group`, `right-bottom-right`, `right-widebottom-right` | 13 each | 0 |
| `T37.02` left-twice 30, `issue-left-twice` 38, `left-twice-reverse` 38, `left-twice-box` 33 | as listed | 0 |
| `right-three` 24, `right-twice-box` 22, `group-left-twice-reverse` 22, `group-right-left-right` 35 | as listed | 0 |
| `group-right-bottom-right` | 22 | **11** (T2) |

Measured with `measurements/row-diffs.mts` (the `describeAuthoredRows` render). Upstream's `T37.0N` rows have no
teoz pragma, and the jar draws them with the same geometry as with `!pragma teoz true`: only `data-source-line`
differs. That's why no `-teoz` copies are kept. A reverted planning prototype of D1 (anchor on the chain, accumulate
the drawn extents and the margins) took 17 rows to 0. It moved none of the 786 `render-hash.mts` rows and left 3,928
sequence tests green (journal row 0).

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on; the driver has already checked it out.
- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `teoz-self-note-stack/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/` or `docs/` while a gate is running.
- No new export is planned. If one appears, run `npm run catalog`, which is drift-gated.

## Measurement commands

Type every command literally, from the repo root.

- **Rows:** `npx tsx plans/teoz-self-note-stack/measurements/row-diffs.mts <dir>`: one line per `.puml`/`.svg` pair.
- **Render hashes:** `npx tsx plans/teoz-self-note-stack/measurements/render-hash.mts /tmp/tsn-<tag>.json`, then
  `diff` two runs. Needs `tests/corpus` (`python3 scripts/populate-corpus.py` if missing).
- **Gate:** `npx vitest run tests/oracle/svg-conformance/teoz-self-note-stack.authored.test.ts --coverage.enabled=false`
  and read the collected count: rows-on-disk plus one per row.
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`.
- **Survey, at exit:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>` (a **git ref**). Exit 1 = a loss.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar and you cannot state its mechanism with
   `file:line`.
2. A pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D4. Amend `decisions.md` with the date, then halt.
5. Any `dist/*.d.ts` change, or a fix that needs a write to `@knowvah/dot-engine`, `~/git/graphviz` or
   `~/git/plantuml`.

**These are not stops:**
- A file outside a task's write-set inside this repository. Change it and journal why.
- A moved render hash that is an improvement: measure it against its oracle, journal the row and its new diff count.
- A separate mechanism found on the way, outside the self-note wrapper chain: measure it, file a `queue:ready` issue
  with the measurement and `file:line` per the filing rules, and continue.

## Push-forward (decide, journal, continue)

- Authoring extra rows for a branch the change reads, each with its jar oracle. Examples: a `top` wrapper between two
  rights, a reverse loop with two rights, `note right` and `& note` mixes, three lefts. Each joins the gate only at 0
  diffs; otherwise it is measured and journaled.
- Rewording a comment the change makes stale, for example `noteAnchor`'s JSDoc ("on a self message at the loop's
  `getMaxX`").
- Rerunning a timed-out vitest or survey at lower load before calling the timeout a finding.

## Blast radius

- **Data model / API:** none. Every touched module is internal; `dist/*.d.ts` must not move.
- **Dependencies:** nothing new.
- **Behaviour:** this changes a self message whose note chain holds two or more `left`/`right` notes, or (in a group's
  clearance and a box margin) a `left`/`right` note with a `top`/`bottom` one: every wrapper now reads the one inside
  it, so a `top`/`bottom` wrapper widens the `getMaxX` a later note reads. A self message with one note per side, and
  any message between two participants, draws as before (`T37.01`, `T37.03`, `T37.05`, and 0 of 786 hashes moved in
  the prototype). *(Amended 2026-12-15 at code review: the first sentence named only `left`/`right` stacks;
  `group-right-bottom`, `right-bottom-right-box` and `left-bottom-left-box` hold the `top`/`bottom` case at 0.)*

## Batches

| Batch | Tasks | Done |
|---|---|---|
| [batch-0](batch-0/overview.md) | T0 commit the brief, baseline hashes | [x] |
| [batch-1](batch-1/overview.md) | T1 anchor each self note on the wrapper before it; 17-row gate | [x] |
| [batch-2](batch-2/overview.md) | T2 a group's clearance and frame through a top/bottom wrapper | [x] |
| [batch-exit](batch-exit/overview.md) | T3 prove what moved, notes | [x] |
| [batch-squash](batch-squash/overview.md) | T4 one commit on the base | [x] |

Also: [decisions.md](decisions.md) · [diagrams/component-map.md](diagrams/component-map.md) ·
[diagrams/data-flow.md](diagrams/data-flow.md) · [decision-journal.md](decision-journal.md)

## Summary (2026-12-15)

- **Tasks:** T0–T4 done as planned: T4 squashed the mission onto `5377bcce5` (one commit; the per-task commits are
  tagged `teoz-self-note-stack/pre-squash`). No task blocked, no issue filed.
- **Outcome:** both issue repros and upstream's `T37.01`–`T37.05` at 0 diffs. The gate
  (`teoz-self-note-stack.authored.test.ts`) holds 32 rows: the planned 18, 7 push-forward probes and 7 code-review
  probes (journal row 7), all at 0.
  T2's residual was in the wrapper chain as D4 expected: `GroupingTile#stableMaxX` reads the outer self wrapper's
  `getDrawnMaxX`, and a `bottom`/`top` wrapper hands on its layout `getMaxX` (`Tile.java:85-91`); the port summed
  widths off the loop. One per-wrapper step, `wrapExtent`, now feeds the layout chain, the box margin and the group
  clearance.
- **Decisions:** D1–D4 held as written. Judgment calls journaled (rows 2–5): two new exports (`wrapExtent`,
  `TileExtent`) with `npm run catalog`; `sequence-tile-margins.ts`/`sequence-note-anchor.ts` touched in T2 outside
  its write-set to share the step; a survey's 13 load timeouts re-surveyed to 0.
- **Gates:** green at every batch close (journal rows 1, 2, 4, 5). `dist/*.d.ts` byte-identical to the base.
  `render-hash.mts`: 811 rows, 0 of the 786 base rows moved. Survey `verdict-diff.mjs 5377bcce5`: lost 0.
- **Follow-ups:** none filed. `.agent-notes/tsn-self-wrapper-folds.md` records the fourth fold of the same wrappers
  (`sequence-layout-parallel-disjoint.ts`, already faithful) and the stale `CommunicationTileSelf.java` line
  citations elsewhere in the sequence engine.
