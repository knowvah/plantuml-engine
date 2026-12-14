# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, confirm the starting state | inline | `plans/negative-zero-numbers/` | — | [x] |

## T0

1. Commit `plans/negative-zero-numbers/` (`docs(plans): add the negative-zero-numbers brief`, footer `Refs: #234`).
2. Run `sweep.py render /tmp/nzn-base.json`. It must print `files with -0 2 tokens 4` and name the two
   `kenari-17-dajo806` rows.
3. Run the survey of every type into `/tmp/nzn-survey-base/` (README).
4. Run `npm run build` and copy `dist/*.d.ts` to `/tmp/nzn-base-dts/`.
5. Run the README gates and journal the counts.

Run the steps one after another: a sweep beside a test run makes both time out.

## Acceptance

- Given the base, when the sweep runs, then it names those two rows and no other.
- Given the base, when the gates run, then all pass and the counts are journaled.

Observability: N/A, no new observable operations. Rollback: Reversible.
