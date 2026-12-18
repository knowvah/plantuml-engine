# error-trace-umlsource (etu, #287, #371)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #287 (label `parity`). #371 is the same mechanism and lands with it. Planned unattended on
2026-12-17 at `feature/parity-queue` `13a528eb1`.

## Objective

The jar's error page lists the trace: the `UmlSource` lines its factory iterated, after preprocessing, up to the refused
line. Ours re-reads the raw source and cuts it at a document position. So we list comments, `!define`s and
`!procedure` bodies, we show an `!include` or `!theme` line instead of its text, we count the wrong lines for the
Welcome block, and we cannot place a refusal inside an include, a loop or a repeated procedure. The async `render()` is
worse: it lists the block without its `@start` line and prints the wrong line number.

Build the page from the located `UmlSource` ([D1](decisions.md#d1-one-located-umlsource-and-the-seed-is-read-off-it)),
and make every refusal carry its exact index in that list ([D2](decisions.md#d2-a-refusal-carries-its-trace-index)).

## Measured targets

`measurements/listing-probe.mts` compares our error page with the jar's, over the 814 jar error pages in
`test-results/dot-cache` and `tests/fixtures`. A throwaway prototype (`measurements/prototype.diff`) gave:

| | at `13a528eb1` | prototype |
|---|---|---|
| `same` (label, line, listing, Welcome, height) | 612 | 644 |
| rows that were `same` or `height` and are not any more | n/a | 0 |

Per-row verdicts: [measurements/plan-rows.txt](measurements/plan-rows.txt). `height` alone is the clock-driven banner
(`PSystemError.java:248`), not a defect. The two rows whose label matches and whose listing still differs are out of
scope: `timing/lamera-74-sago807` (we accept a line the jar refuses) and `ocr-desc-map-dup` (#286).

The prototype is **evidence, not a patch**. It has hacks (`any` casts, regex lookups, post-hoc indexes) and a known
bug ([the `refusalLineOf` trap](decisions.md#traps-found-by-the-prototype)). Write each task test-first.

## Branch

`feature/parity-queue` is already checked out; missions stack on it.

- T0 commits this brief. One unsigned commit per task, in the main checkout, serially, no worktrees.
- Do not create another branch and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `error-trace-umlsource/pre-squash`. Never push.

## Quality gates (at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
npm run catalog      # commit docs/catalog.md when src/ exports change
npx jiti plans/error-trace-umlsource/measurements/listing-probe.mts /tmp/etu-<task>.json
```

Read the test count: a `vitest run <paths>` that collects nothing exits 0. Run the probe alone.

## Stop conditions (halt, journal, report)

1. A conformant corpus row or a ZERO row of an authored gate is lost.
2. A row that is `same` in `listing-probe` at the base is neither `same` nor `height` at a batch close, and one
   diagnosis with the Java open does not explain and fix it.
3. A diagram that draws changes its output (a seed, a gradient id, a `data-source-line`). Only error pages may change.
4. `dist/*.d.ts` changes, or a new dependency is needed.
5. The same gate fails on 2 consecutive fix attempts.
6. A finding contradicts D1 to D8. Amend `decisions.md` with the date, then halt.

## Push-forward (decide, journal, continue)

- Names, module placement and splits forced by the 500-line cap (`src/index.ts` is at 497, `preprocessor.ts` at 489).
- A file outside a task's write-set inside this repository: change it and journal why.
- An existing test that pins our old page or the exact shape of a `ParseRefusal`: update it when the new value is the
  jar's (or is the added index field), and say so in the commit. Never loosen it.
- A `label`-only difference that stays after T6: conformant by the 2026-10-10 ruling; journal it.

## Batches

| batch | tasks | status |
|---|---|---|
| [1: the located source](batch-1/overview.md) | T0 (commit brief), T1, T2 | [x] |
| [2: the exact index](batch-2/overview.md) | T3, T4, T5, T6 | [x] |
| [3: authored gate](batch-3/overview.md) | T7 | [x] |
| [exit: docs, issues](batch-exit/overview.md) | T8, T9 | [x] |
| [squash](batch-squash/overview.md) | T10 | [x] |

## Done when

- [x] `ocr-state-json-comment` and `ocr-desc-json-comment` are in `ERROR_PAGE` and pass the D5 bar of that gate.
- [x] The #371 source (`tests/fixtures/error-trace/classy.puml`) has only footer diffs against its jar oracle.
- [x] `render`, `renderSync` and `renderAll` draw the same error page for the same block, when it builds (an
  include that does not resolve takes the raw-source page, whose `render` line differs from `renderSync`'s).
- [x] `listing-probe`: at least 644 `same`, no row lost (stop 2).
- [x] The new authored gate covers every shape the probes held, for both `renderSync` and `render`.
- [x] All gates green; `dist/*.d.ts` unchanged.

## Documents

- [decisions.md](decisions.md): mechanism, D1 to D8, traps, readiness, pre-flight.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).
- [measurements/](measurements/): the two probe scripts, per-row verdicts, the prototype diff. The probe sources and
  their jar oracles (`measurements/probes/` in the task files) are rows of `tests/fixtures/error-trace/` since T7.

**Settings:** the existing `.claude/settings.autonomous.json` covers every command here. Do not regenerate it: the
SessionStart hook compares it with the live `.claude/settings.json`.

## Mission summary (2026-12-18)

All 11 tasks done, T0 to T10; nothing is blocked. The history before the squash is under the tag
`error-trace-umlsource/pre-squash`. That tag and the shas below exist only in the clone the mission ran in.

| | commit |
|---|---|
| T0 brief | `97055b57f` |
| T1 located source | `770a12938` |
| T2 page from the block's source | `933569365` (catalog: `a946761ce`) |
| T3 index plumbing | `f8d1d7ee7` |
| T4 line factories | `9d4ae6279` |
| T5 uml engines | `40dd5efbb` |
| T6 score | `a3b5bcdaf` |
| T7 authored gate | `1e499f3a7` |
| T8 docs | `1c84241a1` |

- **Result.** `listing-probe` 612 to 645 `same`, none lost. Every diagram that draws is byte-identical to the base.
- **Gates.** `npm test`, typecheck, lint, build, format and docs build exit 0; `dist/*.d.ts` unchanged.
- **For review.** Journal 11 (a multi-line command's error is raised at its closer), 14 (a sequence diagram with no
  participant never owns the page) and 15 (a candidate stopped at a cut no longer sees the failing `<style>`).
- **Follow-ups.** #380 to #384.
- **Review.** 39 items fixed in the same commit (journal 25 to 28). Two were defects: an unclosed multi-line sequence
  note with a bad colour drew, and a multi-line `ref#nosuch` refused at its opener.
