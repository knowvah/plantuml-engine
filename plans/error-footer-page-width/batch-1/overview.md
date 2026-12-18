# Batch 1 — brief and shared helper

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit this brief; record base sha and baseline | inline | `plans/error-footer-page-width/` | — | [x] |
| T1 | `error-page-footer.ts` + unit test | inline | `tests/oracle/svg-conformance/error-page-footer{,.test}.ts` | T0 | [x] |

## T0

1. `git rev-parse HEAD` → journal it as `<base>` unless the execution prompt names one.
2. Re-run both probes (README "Quality gates"); diff their output against `measurements/plan-baseline-*.txt`. A
   difference is a stop (README stop 2) — the tree moved since planning.
3. Commit `plans/error-footer-page-width/` as `docs(plans): brief for error-page footer width (#283)` with
   `Refs: #283` and the harness `Co-Authored-By` trailer.

Batch close: full gates (README). Observability N/A. Rollback Reversible.
