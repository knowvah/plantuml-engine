# Batch 0: brief, base measurement

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, record the start, re-measure the probes on the base | orchestrator | this brief | — | [x] |

## T0

`<base>` is the mission base sha named in the execution prompt.

```sh
git status --porcelain   # only plans/legacy-activity-hidden-extent/ (and allowed .agent-notes/) may appear
git branch --show-current   # must print feature/parity-queue
git config --worktree --get commit.gpgsign   # must print false; if not, set it
git add plans/legacy-activity-hidden-extent
git commit -m "docs(lahe): add the legacy-activity-hidden-extent brief" -m "Refs: #276"
node -p "new Date().toISOString()"   # journal row 1: the mission start
npx tsx plans/legacy-activity-hidden-extent/measurements/measure.mts
npx vitest run tests/oracle/svg-conformance/hidden-note-host.authored.test.ts --coverage.enabled=false
```

- The probes must print `rows 8 zero 8 open 0 throw 0`. Anything else is stop 1.
- The gate must pass with 60 tests collected. Journal both.

Batch 0 closes with the README gates. Planning ran only test and lint on `dff23c760`, so this is the first run of
`typecheck`, `build` and `format:check` on the base.

## Acceptance
- Given the driver has checked out `feature/parity-queue`, when T0 finishes, then `git log -1` is the brief commit and
  journal row 1 holds the start time.
- Given the base tree, when `measure.mts` runs on `measurements/probes/`, then it prints `rows 8 zero 8`.

Observability: N/A — no new observable operations. Rollback: Reversible.
