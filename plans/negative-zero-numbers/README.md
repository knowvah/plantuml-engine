# negative-zero-numbers (nzn)

**At every start and after every compaction, read these first:**

1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md` and its task file

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #234. Planned unattended on 2026-12-13 at `feature/parity-queue` `338cb49e8`.

## Objective

An SVG number that rounds to zero prints `0`, never `-0`, as upstream's `StringUtils.formatDecimal` does. A gate over
`test-results/dot-cache` and the `oracle/goldens/svg-*` trees (D2) then holds it, because `compareSvg` compares numbers
and sees `-0` and `0` as equal.

## Mechanism

Upstream's `trimZeros` ends with `if (s.equals("-0")) return "0";` (`StringUtils.java:639-642` at the oracle pin
`b066ee08`), and its fast path returns `"0"` for a rounded value of 0 before it looks at the sign (`:593-594`). At the
base, our `trimZeros` (`src/core/svg-format.ts:92` at `338cb49e8`) was the older upstream version, without that line. So
`formatDecimal(-0.0000001, 3)` was `-0.000`, trimmed to `-0`.

## Starting state, measured 2026-12-13 on `338cb49e8`

| Population | Renders | Files with `-0` | Tokens |
|---|---|---|---|
| Port, `test-results/dot-cache` | 5948 | 1 (`unknown/kenari-17-dajo806`) | 2 |
| Port, `.puml` under `oracle/goldens` and `tests/fixtures` | 13191 | 1 (`svg-utility/kenari-17-dajo806`, the same source) | 2 |
| Jar, every `.svg` under the three trees | 17663 | 0 | 0 |

`kenari-17-dajo806` is `colors Chocolate`: `points="103.923,270,51.962,300,-0,270,-0,210,…"` against the jar's
`…,0,270,0,210,…`.

The same two sweeps were run with D1's rule in a scratch copy of the tree: those two renders changed, only from `-0` to
`0`, and no `-0` was left. No other render moved.

## Branch

- `feature/parity-queue`, already checked out. Every queue mission stacks on it.
- Do not create another branch, and do not merge main into this one.
- One unsigned commit per task, in the main checkout, serially.
- The squash batch collapses the mission into **one commit** on the base sha named in the execution prompt, and tags
  `negative-zero-numbers/pre-squash`.
- Never push. The user reviews, signs and pushes.

## Quality gates (at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run them in the background: a foreground call stops at 10 minutes.
- `npm run catalog` after a header or export change (drift-gated by `tests/architecture/catalog.test.ts`).
- Never write under `src/`, `tests/`, `docs/`, `oracle/` or `plans/` while a gate or a sweep is running.

## Measurement commands (repo root)

- **Formatter unit tests:** `npx vitest run tests/unit/core/svg-format.test.ts`. Read the count.
- **Every render:** `python3 -I plans/negative-zero-numbers/measurements/sweep.py render <out.json>`, then
  `… sweep.py compare <base.json> <after.json>`. A few minutes a run on a quiet machine.
- **The gate part that holds the affected rows:**
  `npx vitest run tests/oracle/svg-conformance/refusal-coverage.part-3.test.ts`.
- **Survey, every type, without touching the committed reports:**

  ```sh
  mkdir -p /tmp/nzn-survey-base
  for t in $(ls test-results/dot-cache); do
    npx jiti scripts/svg-parity-survey.ts "$t" --out "/tmp/nzn-survey-base/parity-$t.json"
  done
  ```

  Then `python3 -I plans/negative-zero-numbers/measurements/survey-diff.py <base-dir> <after-dir>`.

## Stop conditions (halt, journal, report)

1. A conformant row is lost, or a golden would have to be re-captured, re-pinned or removed.
2. A render changes in any way other than `-0` becoming `0`.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D4. Amend `decisions.md` with the date, then halt.
5. Any `dist/*.d.ts` change other than a comment.
6. A fix needs a write outside this repository.

A file outside a task's write-set but inside this repository is not a stop. Change it when the work needs it, and
journal why.

## Push-forward (decide, journal, continue)

- Wording of JSDoc, test names and failure messages, within D1 to D4.
- Another printer found to write `-0` into a numeric attribute: route it through `svg-format.ts`, citing the upstream
  call it mirrors.
- Rerunning a timed-out test or fixture at lower load before calling it a finding.
- A `gh` call that is denied: put its text in the journal and go on.

## Blast radius

- **Data model, API, dependencies:** none. `svg-format.ts` is not exported from `src/index.ts`.
- **Behaviour:** every SVG number in every engine goes through this function. Only values that round to zero from below
  print differently.

| File | Action | Task |
|---|---|---|
| `src/core/svg-format.ts` | Modify: `trimZeros`, two `@see` lines, the header, the `withDeferredFormat` citation | T1 |
| `src/core/klimt/drawing/svg/svg-graphics-core.ts` | JSDoc of `format` only | T1 |
| `tests/unit/core/svg-format.test.ts` | Modify | T1 |
| `tests/helpers/svg-negative-zero.ts`, `svg-negative-zero.test.ts` | Create | T2 |
| `tests/oracle/svg-conformance/refusal-coverage-gate.ts` | Modify: one measured field, one check | T2 |
| `tests/oracle/svg-conformance/refusal-coverage.test.ts` | Modify: two sample constants | T2 |
| `docs/catalog.md` | Regenerate if it drifts | T1, T2 |
| `planning/next-missions.md`, `.agent-notes/` | Modify | T3 |

**Documentation against code:**

- `svg-format.ts` cites `SvgGraphics.java#trimZeros`. Upstream moved it to `StringUtils.java:627-645` in `7ce022325`, and
  `SvgGraphics#format` (`:482-484`) is now one call to `StringUtils.formatDecimal`. T1 corrects the citations.
- The issue cites `:593` and `:641`, which match the pin. Local Java HEAD is past the pin: read it as
  `git -C ~/git/knowvah/plantuml show b066ee08:<path>`.
- `svg-format.ts`'s header still describes `number-format.ts` as a shim beside it. That file no longer exists. T1 drops
  the sentence (a same-file fix).

## Batches

| Batch | Tasks | Status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: the rule, the gate](batch-1/overview.md) | T1, T2 | [x] |
| [exit](batch-exit/overview.md) | T3 | [x] |
| [squash](batch-squash/overview.md) | T4 | [x] |

## Done when (issue #234)

- [x] No render of the three trees has a `-0` in a numeric attribute.
- [x] The refusal sweep fails on such a token, shown by reverting the rule once.
- [x] The survey loses no conformant row.
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` and `npm run format:check` pass.

## Documents

- [decisions.md](decisions.md): D1 to D4, operational readiness, the auto-confirmed decisions.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md) and [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` is kept. It was not regenerated, because the SessionStart
hook compares it with the live `.claude/settings.json`.

## Summary (2026-12-13)

- **Tasks:** T0 to T3 done as planned, then the squash (T4). None blocked.
- **Result:** two renders of 19139 changed, both `kenari-17-dajo806`, only from `-0` to `0`. No `-0` is left in a numeric
  attribute. No survey row changed (5948 rows, 5777 conformant), and `dist/*.d.ts` is byte-identical.
- **Gate:** the refusal sweep rejects the token. With T1's line removed, part 3 failed on those two rows and nothing else.
- **Decisions:** D1 to D4 held. Two judgement calls are in the journal: the scanner reads whole start tags (row 5), and
  the survey ran with a 240 s limit because of the machine's load (row 2).
- **Review:** 19 findings, none above Suggestion, all applied (journal rows 13 to 15).
- **Follow-ups:** stale comments in other files, logged in `.agent-notes/nzn-stale-citations.md`. No issue filed.
