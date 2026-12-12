# T18b: empty the scripts ratchet

**Read:** `scripts.ratchet.expected-failures.json`; for each entry, the script, its `.out`, our output, and the Java
that produces the line where they differ.

## Steps
1. Group the residuals by mechanism; fix each at its origin in `src/core/sanskrit/` (diagnosis rules: mechanism,
   origin `file:line`, causal chain, ruled out). Journal one row per mechanism.
2. Remove fixed entries. The list must be empty at the end; a script that cannot pass because of a JS platform
   difference (last-ulp `Math`, Unicode tables) is stop condition 6 only if no port of the JDK behaviour is possible;
   otherwise port the JDK behaviour.
3. Journal the `perf/` scripts' wall times (Scalability, `decisions.md`).

## Acceptance
- Given the scripts ratchet, then its expected-failure list is `[]` and all scripts, `uncaught/` and `cases/` pass.
- Given the README gates, then green, coverage ≥ 90/90/90 overall.

Observability: N/A. Rollback: Reversible.
