# license-elk-credit (lec)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #282 ("License page: credit elk-engine once it replaces elkjs"), with the user's ruling of
2026-11-24 in its body: option 2. Planned unattended on 2026-12-16 at `feature/parity-queue` `2b75e2996`.

## Objective

Print the #179 ruling's ELK credit line on the `license` page (`@startuml` / `license` / `@enduml`, and the `licence`
and `LICENSE` spellings), credit nothing for `elkjs`, and re-measure and re-sign the three authored rows
`cov-license`, `cov-licence`, `cov-license-upper`. The line, verbatim from #179's ruling text (its body, line 83):

```
ELK layout by @knowvah/elk-engine (EPL-2.0) https://github.com/knowvah/elk-engine
```

It goes between the KaTeX and pako credits, the order #179's ruling lists them in (D1).

## Why now

#282's condition is met. #265 ("replace elkjs with @knowvah/elk-engine as the only ElkBackend") is `queue:on-branch`,
landed at HEAD `2b75e2996`. `package.json:88` depends on `"@knowvah/elk-engine": "1.2.3"`, and `grep -rn elkjs
package.json src/` is empty. `NOTICE:35-43` already carries the elk-engine notice.

## Starting state, read 2026-12-16 on `2b75e2996`

- `src/diagrams/version/License.ts:119-138`: `CREDITS` ends Twemoji, KaTeX, pako, xmldom, blank. Its JSDoc says the
  ELK line waits for #282.
- `tests/unit/version/License.test.ts:113-132` (its own `CREDITS`), `:156-203` (the 63-line page, `toHaveLength(63)`).
- `tests/unit/version/PSystemLicense.test.ts`: `ROW_SOURCES` (`:123-183`; KaTeX/pako/xmldom are `'measured'`),
  `PAGE_SIZE = ['581px', '767px']` (`:245`), "63" in test names and lengths (`:9`, `:242-244`, `:264-266`, `:295`).
- Rows (`oracle/goldens/svg-utility/authored-baseline.json:335-368`): all three 159 diffs, weighted 188, measured
  2026-11-24 at `50bf68248`, `status: baseline`. Signed in `oracle/accepted-divergences.json:304-330`.
- `DIVERGENCES.md:1646-1664`, "`license` page describes plantuml-engine": item 7 row, "Open questions" paragraph
  (ELK sentence), "Rows" paragraph (581 × 767, 63 lines, 159 / 188).
- `plans/utility-factories-port/measurements/T3-cov/build-authored-baseline.mts:60-73`: the `cov-license` reason
  says "the elk-engine line held back, #282".

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `license-elk-credit/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- A changed export needs `npm run catalog` (drift-gated). This mission changes none.
- Never write under `src/`, `tests/`, `docs/`, `oracle/` or `plans/` while a gate is running.
- The complexity hook blocks a file over 500 lines or a function over 30 NLOC.

## Measurement commands

Type every command literally. Run producers **alone**, and never `cd` below the repo root.

- **Version unit tests:** `npx vitest run tests/unit/version`; read the count.
- **Authored utility rows:** `npx vitest run tests/oracle/svg-conformance/utility.diff-baseline.ratchet.test.ts`.
- **Authored baseline:** `npx jiti plans/utility-factories-port/measurements/T3-cov/build-authored-baseline.mts
  <commit>` (dry run), then the same with `--write`.
- **Ledger gates:** `npx vitest run tests/oracle/svg-conformance/emitter.golden.test.ts
  tests/architecture/divergences-ledger.test.ts`.
- **Every engine, at batch close:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>` (a **git ref**). Exit 1 = a loss.
- **Oracles:** none is re-rendered. The jar's page does not change (stop condition 2).

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar and you cannot state its mechanism with
   `file:line`.
2. A jar oracle (`tests/fixtures/utility/cov-licen*.svg`) would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D5. Amend `decisions.md` with the date, then halt.
5. Any `dist/*.d.ts` change or a new dependency.
6. A fix needs a write to `@knowvah/dot-engine`, `@knowvah/elk-engine`, `~/git/graphviz` or `~/git/knowvah/plantuml`.
7. `elkjs` is found shipping again (`package.json`, `package-lock.json` top-level deps, or `src/`): #282's ruling then
   no longer holds.

**These are not stops:**

- A file outside a task's write-set inside this repository. Change it and journal why.
- The ELK line measures wider than `addMit`'s 570.9 (it should not: xmldom's longer line is narrower). Then the page
  width moves; derive it with the test's own formula (`PSystemLicense.test.ts:238-244`), journal it, continue.
- Row numbers other than any prediction. Record what `build-authored-baseline.mts` measures; never fit.

## Push-forward (decide, journal, continue)

- Rerun a timed-out vitest or survey at lower load before calling the timeout a finding.
- Update every prose sentence that says the ELK line is held back or waits for #282 (grep `#282` and `held back` in
  `src/ tests/ DIVERGENCES.md oracle/ plans/utility-factories-port`). Leave other plans' historical text alone.

## Blast radius

- **Data model / API:** none public. `License` is not exported from `src/index.ts`; `dist/*.d.ts` must not move.
- **Dependencies:** nothing new; `@knowvah/elk-engine` is already a dependency (#265).
- **Behaviour:** only the `license` page text: one more line, so the page grows 12px (64 lines; 581 × 779 by the
  test's formula, `64 × 12 + 2 × 5 + 1`). `about`, `version` and the error page `cov-refuse-license` do not move.

| File | Action | Task |
|---|---|---|
| `src/diagrams/version/License.ts` (`CREDITS` + JSDoc, `:119-138`) | Modify | T1 |
| `tests/unit/version/License.test.ts`, `tests/unit/version/PSystemLicense.test.ts` | Modify | T1 |
| `plans/utility-factories-port/measurements/T3-cov/build-authored-baseline.mts` (`cov-license` reason) | Modify | T2 |
| `oracle/goldens/svg-utility/authored-baseline.json` (three license rows) | Modify | T2 |
| `oracle/accepted-divergences.json` (three entries), `DIVERGENCES.md` (license section) | Modify | T2 |
| `tests/oracle/svg-conformance/parity-*.json`, `docs/parity-report.md` | Modify if changed | batch closes |

Diagram: [diagrams/component-map.md](diagrams/component-map.md).

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: the credit line](batch-1/overview.md) | T1 | [x] |
| [2: rows and accounting](batch-2/overview.md) | T2 | [x] |
| [exit](batch-exit/overview.md) | T3 | [x] |
| [squash](batch-squash/overview.md) | T4 | [x] |

## Mission summary

Completed 2026-12-16: T0-T4 of 5 planned. Pre-squash commits (tag `license-elk-credit/pre-squash`): `b318f8b33` brief,
`791fab962` batch 0 close, `8625f298a` T1, `025440bbd` T2, `e365b0193` batches 1-2 close, then the T3 commit
`e35aea0bf` (the tag's target). The tag `license-elk-credit/pre-review` marks the squash commit as it stood before
the post-mission code review; the review's fixes are amended into the one commit.

- **The line:** `ELK layout by @knowvah/elk-engine (EPL-2.0) https://github.com/knowvah/elk-engine`, byte-identical to
  #179's body line 83, between KaTeX and pako. Page 64 lines, 581 x 779 (was 63, 581 x 767).
- **Rows:** `cov-license`, `cov-licence`, `cov-license-upper` 159 / 188 -> 163 / 197 (measured at `8625f298a`);
  `cov-refuse-license` unchanged. Re-signed per D4. The stamp `8625f298a` is a pre-squash commit, reachable only
  through the local tag `license-elk-credit/pre-squash`; its `src/` is byte-identical to the squash commit's
  (`git diff 8625f298a HEAD -- src` is empty), so the measurement holds for the squash commit.
- **Gates:** test, typecheck, lint, build, format green at every close; survey 0 lost, 0 faults vs `2b75e2996`;
  `dist/*.d.ts` unchanged; parity files timestamp-only (left at HEAD). #282 commented.
- **Flagged for review:** D1 position (between KaTeX and pako) and the D4 signature form; journal rows 9-11: the
  T3-cov builder needed a reason for three rows the re-pin `1f108635c` (upstream `1b659af4e`) hand-wrote, and only the three license rows
  were taken from its output (16 other rows measure lower than their pins, pre-existing; `.agent-notes/lec-T2.md`).
- **Outside the planned write-sets:** `tests/unit/version/PSystemLicenseFactory.test.ts` (pins the page height),
  `build-authored-baseline.mts` beyond the reason, `.agent-notes/lec-T2.md`.
