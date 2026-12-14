# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, confirm the starting state | inline | `plans/include-resolution/` | — | [x] |

## T0

1. Commit `plans/include-resolution/` (`docs(plans): add the include-resolution brief`, footer `Refs: #237`).
2. Make the probes, capture them with the jar, and measure (README commands). Compare with the `base` rows of
   `measurements/plan-baseline.txt`.
3. Run the survey of every type into `/tmp/icr/survey-base/`, with the commands in
   `plans/negative-zero-numbers/README.md`. Set `SVG_PARITY_TIMEOUT_MS=240000` under load.
4. Run `npm run build` and copy `dist/*.d.ts` to `/tmp/icr/base-dts/`.
5. Run the README gates and journal the counts.

Run the steps one after another: a survey beside a test run makes both time out.

## Acceptance

- Given the base, when the probes run, then 35, 26 and 24 of 93 rows agree, and each row equals its `base` row.
- Given the base, when the gates run, then all pass and the counts are journaled.

Observability: N/A, no new observable operations. Rollback: Reversible.
