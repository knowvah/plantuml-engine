# T1: hold the probes, file the separable findings

Decisions: D5. Nothing under `src/` changes.

## Task

1. File S1, S2 and S3 (D5), one issue each, after searching the open issues for the upstream class. Give each its
   source, its measurement and its `file:line`, with labels `parity` and `queue:ready`. An issue numbered above #136
   also needs a `Blocked by #<N>.` line in the body of #136.
2. Copy the 35 probes to `tests/fixtures/activity-branch-colour/`, without the `ewc-` prefix, each `.svg` beside its
   `.puml`. Re-render the oracles with `scripts/oracle-render.sh` and compare: the 34 drawn rows must match byte for
   byte. The error page (`v-elseif-unknown`) may differ, because its banner varies between runs.
3. Write the gate on the model of `unresolved-colour.authored.test.ts`, with three row kinds:
   - `ZERO`: the 12 rows at 0 today, each group with the Java line that makes it a guard (D2, D3, D4);
   - `OPEN`: the 22 others the jar draws, at their base counts from `measurements/plan-baseline.txt`, naming #230;
   - `NEUTRAL`: `v-elseif-unknown`, pending until T3.

   An open row whose count drops below its ceiling must fail with a message that says to move it, so a landing task
   cannot leave it stale. Reuse the helpers the model imports (`compareSvg`, `invalidColours`, `setErrorPageObserver`);
   extract a shared one to `tests/helpers/` rather than copy it, if it is not exported.
4. Commit: `test(activity): hold branch arrow colours in an authored gate`, footer `Refs: #230`.

## Read-set

- `tests/oracle/svg-conformance/unresolved-colour.authored.test.ts:1-50,86-274`
- `.agent-notes/auc-activity-unknown-colour.md`

## Acceptance

- Given the 35 `.puml` files, when the gate runs, then its manifest equals the directory and all rows pass.
- Given any `ZERO` row, when rendered, then `compareSvg` gives 0 diffs.
- Given the open issues, when listed, then S1, S2 and S3 each have one, and no twin was filed.

Observability: N/A. Rollback: Reversible.
