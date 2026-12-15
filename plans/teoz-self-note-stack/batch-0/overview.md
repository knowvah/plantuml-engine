# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, record the start, hash the base | orchestrator | this brief | — | [x] |

## T0

`<base>` is the mission base sha named in the execution prompt.

```sh
git status --porcelain   # only plans/teoz-self-note-stack/ (and allowed .agent-notes/) may appear
git branch --show-current   # must print feature/parity-queue
git config --worktree --get commit.gpgsign   # must print false; if not, set it
git add plans/teoz-self-note-stack
git commit -m "docs(tsn): add the teoz-self-note-stack brief" -m "Refs: #240"
node -p "new Date().toISOString()"   # journal row 1: the mission start
npx tsx plans/teoz-self-note-stack/measurements/render-hash.mts /tmp/tsn-base.json
npx tsx plans/teoz-self-note-stack/measurements/row-diffs.mts plans/teoz-self-note-stack/measurements/fixtures
```

Journal the `rows N` count (786 at planning) and the row diffs, which must match the README's starting-state table.
The every-engine survey baseline is the committed `tests/oracle/svg-conformance/parity-*.json` at `<base>`.
`verdict-diff.mjs` reads it from the ref, so T0 needs no survey. Snapshot the d.ts: `npm run build`, then copy
`dist/*.d.ts` to `/tmp/tsn-base-dts/`.

Batch 0 closes with the README gates. Planning ran only test and lint, so this is the first run of `typecheck`,
`build` and `format:check` on the base.

## Acceptance
- Given the driver has checked out `feature/parity-queue`, when T0 finishes, then `git log -1` is the brief commit and
  journal row 1 holds the start time.
- Given the base tree, when `render-hash.mts` runs, then `/tmp/tsn-base.json` exists and its row count is journaled.

Observability: N/A — no new observable operations. Rollback: Reversible.
