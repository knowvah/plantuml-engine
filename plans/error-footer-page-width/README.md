# error-footer-page-width (efw, #283)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #283 (label `parity`), ruled 2026-11-24 (option 1). Planned unattended on 2026-12-17 at
`feature/parity-queue` `e507394c3`.

## Objective

On an error page with no Welcome block, the version line is the widest text, so it sets the page width. Ours is
`plantuml-engine version …` (345.975 wide) and the jar's is `PlantUML version …` (371.25 wide), so the page is 358
where the jar's is 384. The ruling counts that width diff as footer. Implement the rule once, in a shared harness
helper ([D1](decisions.md#d1-one-shared-helper-and-the-three-gates-import-it)), on the width axis only
([D2](decisions.md#d2-exempt-only-the-width-axis-svgwidth-and-svgviewbox2)), gated on the version block being the
widest block on both pages ([D3](decisions.md#d3-comes-from-the-version-line-means-the-version-block-is-the-widest-block-on-both-pages)).
Wire all three authored gates to it, move the 17 rows the rule clears to `ERROR_PAGE`, and record the ruling in the
docs.

Mechanism: `PSystemError.java:116-135` (quoted in [decisions.md](decisions.md#the-mechanism-quote-it-again-before-you-rely-on-it)).

## Rows that move to ERROR_PAGE (measured at planning)

Each row has exactly 7 diffs today: 5 on the footer, plus `svg/@width` and `svg/@viewBox[2]` at 358/384
([measurements/plan-baseline-footer.txt](measurements/plan-baseline-footer.txt)).

| Gate | Rows | Task |
|---|---|---|
| `class-oneline-body` | `ocb-long`, `ocb-mix-database-body`, `ocb-mix-database-empty` | T2 |
| `actor-line-routing` | `alr-pf-box`, `alr-seq-only` | T3 |
| `object-colour-refusal` | `ocr-long`, `ocr-multiline`, `ocr-multiline-back`, `ocr-json-multi`, `ocr-pf-package`, `ocr-pf-state-mixed`, `ocr-json-nested`, `ocr-state-json-nested`, `ocr-state-json`, `ocr-desc-json`, `ocr-state-json-dup`, `ocr-desc-json-nested` | T4 |

**These stay OPEN, unchanged `maxDiffs` and reason:** `ocr-desc-json-comment` and `ocr-state-json-comment` (#287), and
`ocr-desc-map-dup` (#286; D3 must *not* exempt its 383/384 width). Rows with a Welcome block are unaffected.

## Branch

`feature/parity-queue` is already checked out; missions stack on it.

- T0 commits this brief. One unsigned commit per task, in the main checkout, serially, no worktrees.
- Do not create another branch and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `error-footer-page-width/pre-squash`. Never push.

## Quality gates (at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Read the test count. A `vitest run <paths>` that collects nothing exits 0.
- Single gate: `npx vitest run tests/oracle/svg-conformance/<gate>.authored.test.ts`.
- Re-measure: `npx jiti plans/error-footer-page-width/measurements/footer-probe.mts` (and `widest-probe.mts`). Run each
  alone from the repo root.
- `npm run catalog` must leave `docs/catalog.md` unchanged (no `src/` export changes).

## Stop conditions (halt, journal, report)

1. A change under `src/` is needed. This mission is harness and docs only.
2. A row outside the 17 above changes bucket, or one of the 17 still has a non-footer diff after its gate is wired.
   Measure it and state its mechanism before you continue.
3. A height-axis diff (`svg/@height`, `svg/@viewBox[3]`) would have to be exempted to move a row (contradicts D2).
4. The same gate fails on 2 consecutive fix attempts.
5. A finding contradicts D1 to D5. Amend `decisions.md` with the date, then halt.
6. Any `dist/*.d.ts` change or a new dependency.

## Push-forward (decide, journal, continue)

- Helper and test naming, comment wording, `describe` layout.
- A file outside a task's write-set inside this repository: change it and journal why.
- Stale "#283 (needs-ruling)" text found anywhere in `tests/` or `docs/`: update it.

## Blast radius

No data model, API contract, dependency or `src/` change. The bar of the three authored gates moves, and only where
D3 holds.

| File | Action | Task |
|---|---|---|
| `tests/oracle/svg-conformance/error-page-footer.ts` | Create | T1 |
| `tests/oracle/svg-conformance/error-page-footer.test.ts` | Create | T1 |
| `tests/oracle/svg-conformance/class-oneline-body.authored.test.ts` | Modify | T2 |
| `tests/oracle/svg-conformance/actor-line-routing.authored.test.ts` | Modify | T3 |
| `tests/oracle/svg-conformance/object-colour-refusal.authored.test.ts` | Modify | T4 |
| `docs/svg-conformance.md`, `DIVERGENCES.md` | Modify | T5 |

## Batches

| batch | tasks | status |
|---|---|---|
| [1: shared helper](batch-1/overview.md) | T0 (commit brief), T1 | [x] |
| [2: wire the three gates](batch-2/overview.md) | T2, T3, T4 | [x] |
| [exit: docs, issue](batch-exit/overview.md) | T5, T6 | [x] |
| [squash](batch-squash/overview.md) | T7 | [x] |

## Done when (issue #283)

- [x] The rule is defined once (`error-page-footer.ts`) and used by all three authored gates; no local `footerPaths`.
- [x] The 17 rows above are in `ERROR_PAGE` and pass their D-bar; `ocb-long` among them, as the ruling requires.
- [x] `ocr-desc-map-dup`, `ocr-desc-json-comment`, `ocr-state-json-comment` are OPEN with unchanged `maxDiffs`.
- [x] `docs/svg-conformance.md` "Error pages" records the 2026-11-24 ruling.
- [x] All gates green; `dist/*.d.ts` and `docs/catalog.md` unchanged.

## Documents

- [decisions.md](decisions.md): ruling, mechanism, D1 to D5, readiness, pre-flight.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).
- [measurements/](measurements/): the two probes and their planning output.

**Settings:** the existing `.claude/settings.autonomous.json` covers every command here (`npm`, `npx`, `git`, `gh
issue`). Do not regenerate it: the SessionStart hook compares it with the live `.claude/settings.json`.

## Mission summary (2026-12-17)

- **Tasks:** T0 to T7 complete as planned: the mission is one commit on `e507394c3`. No task blocked, no stop condition
  hit.
- **Pre-squash commits** (reachable only through the local tag `error-footer-page-width/pre-squash`): `ede0f1ad7` T0
  brief · `3e4757c10` T1 helper (batch-1 close) · `a850e043c` T2 · `31309ed79` T3 · `152f046db` T4 (batch-2 close) · `ee9d5885c` T5 docs · T6 (exit close).
- **Decisions:** 10 journal rows, none flagged for review. D1 to D5 applied as written; D2 and D3 restated on #283
  (comment 7825602786) so the maintainer can widen `WIDTH_PATHS` if the literal list was meant.
- **Gates (exit):** `npm test -- --maxWorkers=4` 2585 files passed, 1 skipped; 58490 passed, 5 expected fail, 7 skipped,
  28 todo; typecheck, lint, build, format:check, `docs:build` exit 0; `npm run catalog` no drift; no `src/` or
  `dist/*.d.ts` diff from `e507394c3`.
- **Buckets:** class-oneline-body ZERO 10 / ERROR_PAGE 13 / OPEN 5; actor-line-routing 41 / 7 / 3;
  object-colour-refusal 8 / 32 / 5.
- **Review (2026-12-17):** `/code-review` findings applied and amended into the mission commit (journal row 11); the
  pre-review commit is at the local tag `error-footer-page-width/pre-review`.
- **Follow-ups:** none new. #286 and #287 still hold their rows.
