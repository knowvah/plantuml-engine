# Batch 0: brief

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, record the start | orchestrator | this brief | — | [x] |

## T0

`<base>` is the mission base sha named in the execution prompt.

```sh
git status --porcelain   # only plans/no-valid-start-error/ (and allowed .agent-notes/) may appear
git branch --show-current   # must print feature/parity-queue
git config --worktree --get commit.gpgsign   # must print false; if not, set it
git add plans/no-valid-start-error
git commit -m "docs(nvs): add the no-valid-start-error brief" -m "Refs: #263"
node -p "new Date().toISOString()"   # journal row 1: the mission start
```

Snapshot the d.ts: `npm run build`, then copy `dist/*.d.ts` to `/tmp/nvs-base-dts/` (stop 2 compares against it).

Batch 0 closes with the README gates. `typecheck`, `build`, `format:check` and `test:e2e` were not run at planning
(test and lint were), so this is their first run on the base.

## Acceptance
- Given the driver has checked out `feature/parity-queue`, when T0 finishes, then `git log -1` is the brief commit and
  journal row 1 holds the start time.

Observability: N/A — no new observable operations. Rollback: Reversible.
