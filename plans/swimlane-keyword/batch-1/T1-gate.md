# T1: hold the probes, file the separable findings

Decisions: D5, D6. Nothing under `src/` changes.

## Task

1. File S1 to S4 (D6), one issue per upstream mechanism, after searching the open issues for the upstream class. Read
   the Java first, so that each issue names its mechanism with `file:line`. If S3 turns out to be S1's mechanism, file
   one. Give each its source and its measurement, with labels `parity` and `queue:ready`. An issue numbered above #136
   also needs a `Blocked by #<N>.` line in the body of #136.
2. Copy the 76 probes to `tests/fixtures/activity-swimlane-keyword/`, each `.svg` beside its `.puml`. Re-render the
   oracles with `scripts/oracle-render.sh` and compare: the 65 drawn rows must match byte for byte. The 11 error pages
   may differ, because the banner varies between runs.
3. Write the gate on the model of `activity-branch-colour.authored.test.ts`, with four row kinds:
   - `ZERO`: the 2 rows at 0 today (`pipe-colour-name`, `pipe-gradient`);
   - `ERROR`: the jar errors and our error page must draw. 4 rows today: `late`, `name-glued`, `name-none`, `name-pipe`.
     Assert the jar's message and our `errorPage`, never a diff count;
   - `OPEN`: every other row, at its exact base count from `measurements/plan-baseline.txt`, naming #231;
   - `NEUTRAL`: empty until T3. The four rows `colour-only`, `colour-pipe-name`, `one-unknown` and `two-unknown` start in
     `OPEN`, and their count is that of our error page against the jar's.

   An error page's count is stable only while the committed `.svg` is, so do not re-render those oracles later.
   Reuse `tests/helpers/authored-render.ts`.
4. Commit: `test(activity): hold the swimlane keyword in an authored gate`, footer `Refs: #231`.

## Read-set

- `tests/oracle/svg-conformance/activity-branch-colour.authored.test.ts`
- `tests/helpers/authored-render.ts`
- `.agent-notes/auc-activity-unknown-colour.md` (the error-page banner; one lane is never drawn)

## Acceptance

- Given the 76 `.puml` files, when the gate runs, then its manifest equals the directory and all rows pass.
- Given the open issues, when listed, then each D6 mechanism has one, and no twin was filed.

Observability: N/A. Rollback: Reversible.
