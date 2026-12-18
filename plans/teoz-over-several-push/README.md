# teoz-over-several-push (tosp)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #268, found while porting upstream `cf9e4d42a` (#3022). Planned unattended on 2026-12-17 at
`feature/parity-queue` `f6584edd6`.

## Objective

In a teoz `&` run, the jar pushes a note over several participants and the tile beside it apart. The port never does,
so its diagram comes out narrower and the lifelines sit in the wrong places. In the issue's repro, the jar's diagram
is 276 wide, with A at x=21.681 and C at x=253.481. The port's is 219 wide, with A at 129.638 and C at 196.756.

`PlayingSpace#ensureDisjoint` (`teoz/PlayingSpace.java:238-286`) pushes `bMin.ensureBiggerThan(aMax)` unless
`cannotPushApart` (`:294-311`, already ported) holds. For a note over several participants:
- `NoteTile#getMinX` is `min(middle(posC1, posC2) - used/2, posB1)` and `getMaxX` is `max(… + used, posD2)`
  (`NoteTile.java:191-209,315-332`).
- `used` is `max(preferred, posD2 - posB1)`, read before the row is solved (`getUsedWidth`, `:176-188`).

The port's `noteTileFootprint` (`src/diagrams/sequence/sequence-note-width.ts`) returns `undefined` for that note,
because no `Anchor` spells a midpoint, so `parallelDisjoint` registers nothing. This mission adds a midpoint
`Anchor` (D1), carries the pre-solve `posB` on the `Scan` (D2), and gives both the lone `NoteTile` (T1) and a `/`
group's `NotesTile` (T2, D3) their over-several footprints. A new all-zero gate holds the 22 rows (D4).

**Done when**
- [x] The issue's repro (`issue-over-left-of`) and the two upstream #3022/#3019 fixtures (`tests/fixtures/teoz-3022/`)
      render at 0 diffs against the jar.
- [x] All 22 rows in `measurements/fixtures/` are in `tests/fixtures/teoz-over-several-push/`, held at 0 by
      `teoz-over-several-push.authored.test.ts`.
- [x] No conformant row or pinned golden is lost (render-hash diff, survey verdicts).
- [x] The group-beside-`&` gap ([decisions.md](decisions.md), "Out of scope") is filed as its own issue with its
      measurements.

## Starting state, measured 2026-12-17 on `f6584edd6`

| Rows | Diffs on base | Planning prototype |
|---|---|---|
| `message-then-over`, `over-activated`, `over-box`, `over-left-of-same-end`, `reverse-message-then-over` (controls) | 0 each | 0 |
| `issue-over-left-of`, `over-over`, `over-reversed-left-of`, `over-run-of-three`, `over-same-twice` | 45 each | 0 |
| `over-three-wide` 52, `over-hnote-rnote` 33, `over-then-group` 32 | as listed | 0 |
| `over-then-over`, `right-of-then-over`, `right-of-then-over-reversed` | 27 each | 0 |
| `over-then-message` 23, `over-wide-left-of` 20, `over-left-of-wide-gap` 20 | as listed | 0 |
| `notes-group-then-right` 18, `notes-group-several-second` 20 (T2) | as listed | 0 |
| `over-right-of` | 0 (the push is slack) | 0 |
| `tests/fixtures/teoz-3022/` (2, `cannotPushApart` true) | 0 each | 0 |

Measured with `measurements/row-diffs.mts`, which is the `describeAuthoredRows` render. Every row carries
`!pragma teoz true`. The jar SVGs were rendered with `scripts/oracle-render.sh` at the pin `1b659af4e`.
`measurements/planning-prototype.diff` is a reverted throwaway prototype of D1 + D2 + D3, kept as evidence only. It
moved 0 of 94 `render-hash.mts` rows (journal row 0). Implement from the task specs with TDD, not by applying the
diff: it takes shortcuts the specs forbid, such as an optional `headWidths` field and a silent `M: 1` rank.

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on; the driver has already checked it out.
- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `teoz-over-several-push/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/` or `docs/` while a gate is running.
- If an export is added, removed or renamed, or a module header the catalog quotes changes, run `npm run catalog`.
  The catalog is drift-gated.

## Measurement commands

Type every command literally, from the repo root.

- **Rows:** `npx tsx plans/teoz-over-several-push/measurements/row-diffs.mts <dir>`: one line per `.puml`/`.svg` pair.
- **Render hashes:** `npx tsx plans/teoz-over-several-push/measurements/render-hash.mts /tmp/tosp-<tag>.json`, then
  `diff` two runs. It needs `tests/corpus` (run `python3 scripts/populate-corpus.py` if it is missing).
- **Gate:** `npx vitest run tests/oracle/svg-conformance/teoz-over-several-push.authored.test.ts --coverage.enabled=false`
  and read the collected count: one rows-on-disk test plus one per row.
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`.
- **Survey, at exit:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>` (a **git ref**). Exit 1 = a loss.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar and you cannot state its mechanism with
   `file:line`.
2. A pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D5. Amend `decisions.md` with the date, then halt.
5. Any `dist/*.d.ts` change, or a fix that needs a write to `@knowvah/dot-engine`, `~/git/graphviz` or
   `~/git/knowvah/plantuml`.

**These are not stops:**
- A file outside a task's write-set inside this repository. Change it and journal why.
- A moved render hash that is an improvement: measure it against its oracle, journal the row and its new diff count.
- A separate mechanism found on the way, outside the over-several footprint: measure it, file a `queue:ready` issue
  with the measurement and `file:line` per the filing rules (`.claude/issue-queue-custom/README.md`, "Filing
  rules"), and continue.

## Push-forward (decide, journal, continue)

- Authoring extra rows for a branch the change reads, each with its jar oracle. Examples: a `create` message beside
  the note, an over-several note in the middle of a run of four, a `/` group of two over-several notes. Each row
  joins the gate only at 0 diffs; otherwise measure it and journal it.
- Rewording a comment the change makes stale, for example `noteTileFootprint`'s JSDoc ("which no Anchor spells")
  and `otherChild`'s.
- Rerunning a timed-out vitest or survey at lower load before calling the timeout a finding.

## Blast radius

- **Data model / API:** none. Every touched module is internal, and `dist/*.d.ts` must not move.
- **Dependencies:** nothing new.
- **Behaviour:** this changes a top-level `&` run in which one tile of a pair is a note over several participants,
  or a `/` group holding one. The pair is now pushed apart unless `cannotPushApart` holds. Nothing else reads the
  new anchor, and no group footprint takes a standalone note (`otherChild`, unchanged). In the prototype, 0 of 94
  rows holding an over-several note moved, `gacujo-48-leto751` included.

## Batches

| Batch | Tasks | Done |
|---|---|---|
| [batch-0](batch-0/overview.md) | T0 commit the brief, baseline hashes | [x] |
| [batch-1](batch-1/overview.md) | T1 a lone note over several gets its footprint; 20-row gate | [x] |
| [batch-2](batch-2/overview.md) | T2 a `/` group's over-several member; 2 rows | [x] |
| [batch-exit](batch-exit/overview.md) | T3 prove what moved, file the group gap, notes | [x] |
| [batch-squash](batch-squash/overview.md) | T4 one commit on the base | [x] |

Also: [decisions.md](decisions.md) · [diagrams/component-map.md](diagrams/component-map.md) ·
[diagrams/data-flow.md](diagrams/data-flow.md) · [decision-journal.md](decision-journal.md)

## Summary (2026-12-17)

- **Tasks:** T0 to T4 done as planned (5 of 5).
- **Outcome:**
  - The issue's repro and both `teoz-3022` fixtures render at 0 diffs.
  - `teoz-over-several-push.authored.test.ts` holds 26 rows at 0: the 22 planned rows plus 4 push-forward probes
    (journal row 10). Three of the probes diverged on the base (20, 59 and 20 diffs).
  - `render-hash.mts` shows 0 of the 94 base rows moved.
  - The survey lost 0 verdicts, and no `parity-*.json` changed beyond `generatedAt`.
  - `dist/*.d.ts` is unchanged.
- **Interface:** `Anchor = PointAnchor | MiddleAnchor`, and the `Scan` carries `headWidths` and `posB` (from
  `preSolvePosB`).
- **Decisions to review:** 17 journal rows.
  - Row 5: files outside the write-set, a test helper (`tests/helpers/sequence-scan.ts`), and the exported
    `computeParticipantWidths`.
  - Row 6: a unit expectation corrected against `RealMiddle2`'s convergence, not fitted.
  - Row 14: the follow-on's title was edited to match the measurement.
  - Row 15: stale `real/` and `PlayingSpace` cites were corrected beyond the brief's list.
- **Gates:** green at every batch close.
  - At T3, `npm test` first failed on catalog drift from a re-cited module header. One fix: `npm run catalog`.
- **Follow-ons:**
  - #379: a `&` tile after a group. Upstream folds a standalone note child's footprint into the group, and the
    port's `otherChild` does not. The diagram also ends above the group frame, probably the unmodelled ink term of
    `PlayingSpace#getPreferredHeight`.
  - `.agent-notes/tosp-real-cite-shift.md`: the `real/` cites shifted by upstream `da5bc43bf00`, for a cleanup PR.
