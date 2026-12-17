# Batch 0: brief

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, record the start | orchestrator | this brief | — | [x] |

## T0

`<base>` is the mission base sha named in the execution prompt.

```sh
git status --porcelain   # only plans/stdlib-json-channel/ (and allowed .agent-notes/) may appear
git branch --show-current   # must print feature/parity-queue
git config --worktree --get commit.gpgsign   # must print false; if not, set it
git add plans/stdlib-json-channel
git commit -m "docs(sjc): add the stdlib-json-channel brief" -m "Refs: #249"
node -p "new Date().toISOString()"   # journal row 1: the mission start
```

Snapshot the d.ts: `npm run build`, then copy `dist/*.d.ts` (recursively, keeping paths) to `/tmp/sjc-base-dts/`.
Re-run the planning probe on the base (README "Re-probe") and journal the 43-row counts: it is the row baseline
stop 2 is judged against.

Batch 0 closes with the README gates. `typecheck`, `build` and `format:check` were not run at planning (test and lint
were), so this is their first run on the base.

## Acceptance
- Given the driver has checked out `feature/parity-queue`, when T0 finishes, then `git log -1` is the brief commit and
  journal row 1 holds the start time and the re-probe counts (22 failing named rows, 15 at 0, 6 other).

Observability: N/A — no new observable operations. Rollback: Reversible.
