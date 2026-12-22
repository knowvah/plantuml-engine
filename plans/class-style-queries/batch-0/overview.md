# Batch 0: brief and baseline

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, take the remaining baselines | orchestrator | this brief | none | [x] |

## T0

`<base>` is the mission base sha named in the execution prompt.

```sh
git status --porcelain      # only plans/class-style-queries/ and .agent-notes/csq-plan.md may appear
git branch --show-current   # must print feature/parity-queue
git config --worktree --get commit.gpgsign   # must print false; if not, set it
git add plans/class-style-queries .agent-notes/csq-plan.md
git commit -m "docs(csq): add the class-style-queries brief" -m "Refs: #308"
node -p "new Date().toISOString()"   # journal row 1: the mission start
```

1. Run the quality gates in the task contract. At planning only lint and `npm test` were run, and three tests timed out
   under load, so this is the first complete run: journal the counts and the coverage.
2. Copy `dist/*.d.ts` to `/tmp/csq-base-dts/`.
3. Journal the theme-read count (697 at planning) and the cache row counts: 874 in `test-results/dot-cache/class`, 81 in
   `object`. If the cache is missing, run `npm run svg:survey` once.

The every-engine baseline is the committed `tests/oracle/svg-conformance/parity-*.json` at `<base>`; `verdict-diff.mjs`
reads it from the ref, so T0 needs no survey.

## Acceptance
- Given the driver has checked out `feature/parity-queue`, when T0 finishes, then `git log -1` is the brief commit and
  the journal holds the start time, the counts and the gate results.
- Given the base tree, then all five gates pass, with any timeout rerun and explained.

Observability: N/A. Rollback: Reversible (revert the commit).
