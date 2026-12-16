# no-valid-start-error (nvs)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #263 (2026-11-23 upstream fixture sweep; maintainer ruling 2026-11-23; upstream fix
landed in the pinned `1b659af4e`, comment 2026-12-15). Planned unattended on 2026-12-15 at `feature/parity-queue`
`ea5aa11fd`.

## Objective

A source with no closed `@start…@end` block draws the Welcome panel in the port (`src/index.ts:358,396,418` →
`welcomeSvg`, `src/core/error/error-diagrams.ts:147`). The jar's library string API draws an error image instead:
`SourceStringReader.java:174-177` → `noValidStartFound` (`:272-277`), green-on-black bold sans-serif 14, reading
`@start<type> without @end<type>` when a block opened and never closed, or `No valid @start/@end found, please
check the version` when none opened (`getNoValidStartMessage`, `:265-270`; the type from
`BlockUmlBuilder.java:142-147`). The ruling says mirror it, for every diagram type, with no divergence entry.
This mission ports the unclosed-type capture (D2), draws the image (D3), and pins 12 rows against jar oracles
rendered through the string API (D6).

**Done when**
- [x] `renderSync`, `renderPagesSync`, `render` and `renderPages` return the jar's image, 0 `compareSvg` diffs, on
      the 11 `blocks=0` rows of `measurements/planning-probe-report.txt` (upstream `T07.05` among them), and still
      draw block 1 on `closed-then-unclosed` (0 diffs).
- [x] `renderAll` still returns `[]` for a block-less source (D4).
- [x] No test or e2e spec still asserts the Welcome panel for a block-less source; `expectNoErrorDiagram` rejects
      the new image (D5).
- [x] The four gates are green; `docs/catalog.md` regenerated.

## Starting state, measured 2026-12-15 on `ea5aa11fd`

Jar rows and messages: [measurements/planning-probe-report.txt](measurements/planning-probe-report.txt). Ours: the
Welcome panel, 12 diffs, on every `blocks=0` row probed; `closed-then-unclosed` 0 diffs. A prototype of D3 was
byte-identical to the jar on both message kinds. Inputs, jar SVGs and the probe are staged in
`measurements/fixtures/`; T2 `git mv`s them to `tests/fixtures/no-valid-start/`.

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on; the driver has already checked it out.
- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `no-valid-start-error/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
npm run test:e2e   # T2 edits tests/e2e/rendering.spec.ts
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/` or `docs/` while a gate is running.
- T1 adds an export under `src/` and T2 removes one: run `npm run catalog` (drift-gated) before their gates.
- `src/index.ts` is 495 lines against the 500-line hook cap: T2's edit there must not grow it past 500.
- A `TestTimeoutError` under high load is not a finding: rerun that file alone at lower load.

## Measurement commands

Type every command literally, from the repo root.

- **String-API oracle** (the CLI writes no SVG for these rows):
  `java -DPLANTUML_DETERMINISTIC_TEXT=true -Djava.awt.headless=true -cp oracle/dist/plantuml-oracle.jar tests/fixtures/no-valid-start/NoValidStartProbe.java <abs-out-dir> <puml...>`
  (before T2's move, the probe is at `plans/no-valid-start-error/measurements/fixtures/`).
- **Gate:** `npx vitest run tests/integration/no-valid-start.test.ts --coverage.enabled=false`; journal the count.

## Stop conditions (halt, journal, report)

1. A row disagrees with its jar SVG (non-zero diff, wrong message). That is a defect, not a pin to adjust: enter
   diagnosis (`~/.claude/rules/diagnosis.md`) and state the mechanism with `file:line`. Fix it when the fix stays in
   this brief's files with the upstream line quoted (journal it); otherwise halt.
2. A change to the signature of `buildBlockUmls`, `rawBlocksOf` or any `src/index.ts` export, or any
   `dist/*.d.ts` change.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D6. Amend `decisions.md` with the date, then halt.
5. A fix that needs a write to `@knowvah/dot-engine`, `~/git/graphviz` or `~/git/plantuml`.
6. Anything that would add a `DIVERGENCES.md` entry or a signed conformance row: the ruling says none is needed.

**These are not stops:**
- A file outside a task's write-set inside this repository. Change it and journal why (e.g. another test that pins
  the Welcome panel for a block-less source: flip it to the new image).
- A separate mechanism found on the way: measure it, file a `queue:ready` issue with the measurement and `file:line`,
  continue.

## Push-forward (decide, journal, continue)

- An extra authored row (a `@startuml` opened inside a `!if` that never closes, a CRLF source, a `@start` after
  `@pause` at EOF), each with its string-API oracle; it joins only when it agrees, otherwise stop 1.
- The `#lizard forgives` placement in `splitRawBlocks` (pre-existing CCN 13; see T1).
- Wording of the doc and comment updates.

## Blast radius

- **Data model:** none.
- **API:** no signature change. Output for a source with no closed block changes from the Welcome panel to the jar's
  error image, as the ruling orders. `fix`, not a breaking change: the input is invalid and the new output is the
  upstream contract. New internal exports: `readBlockUmls`, `BlockUmlBuilderResult` (`BlockUmlBuilder.ts`),
  `noValidStartSvg`, `getNoValidStartMessage` (`error-diagrams.ts`); `welcomeSvg` removed. None is re-exported
  from `src/index.ts`.
- **Dependencies:** nothing new.

## Batches

| Batch | Tasks | Done |
|---|---|---|
| [batch-0](batch-0/overview.md) | T0 commit the brief | [x] |
| [batch-1](batch-1/overview.md) | T1 unclosed type; T2 the image, wiring, rows | [x] |
| [batch-exit](batch-exit/overview.md) | T3 docs, notes, close-out | [x] |
| [batch-squash](batch-squash/overview.md) | T4 one commit on the base | [x] |

Also: [decisions.md](decisions.md) · [diagrams/component-map.md](diagrams/component-map.md) ·
[diagrams/data-flow.md](diagrams/data-flow.md) · [decision-journal.md](decision-journal.md)

## Summary (2026-12-15)

- **Tasks:** T0–T3 done as planned; T4 squashes. Commits before the squash: `598b6300f` (T0), `003d4a1e0` (T1),
  `590ab249f` (T2), T3's close-out.
- **Outcome:** all four first-diagram entry points draw the jar's string-API image on the 11 `blocks=0` rows (0
  `compareSvg` diffs) and block 1 on `closed-then-unclosed`; `renderAll` still `[]`; `expectNoErrorDiagram`
  rejects the image; no `dist/*.d.ts` change; `welcomeSvg` deleted.
- **Decisions journalled:** 9 rows. For review: the split import in `src/index.ts` (500-line cap), the retargeted
  spy in `tests/unit/render-options-filename.test.ts`, and the `PSystemWelcome.ts` header edit (both outside the
  write-set).
- **Gates:** green at every batch close (2583 test files, coverage 97.33/93.3/97.74/98.28, e2e 33). The base e2e
  run needed the Playwright 1.66 browser build installed into the tool cache first.
- **Follow-ups:** none filed. The known gap stays recorded, not fixed: the port splits raw lines where upstream
  splits the preprocessor's output (D2).
- **Review (2026-12-15):** `/code-review` found 0 Critical/Warning; its 16 Suggestions and 1 Note are amended into
  the mission commit (journal row 11), adding a CRLF row (13 rows now). One more D2 symptom measured, not fixed: a
  failing `!include` outside every block pre-empts the image (`.agent-notes/nvs-include-outside-block.md`).
