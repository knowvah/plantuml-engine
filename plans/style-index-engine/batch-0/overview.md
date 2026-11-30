# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, record the start, snapshot the d.ts | orchestrator | this brief | none | [ ] |

## T0

`<base>` is the mission base sha named in the execution prompt.

```sh
git status --porcelain   # only plans/style-index-engine/ and .agent-notes/sie-plan.md may appear
git branch --show-current   # must print feature/parity-queue
git config --worktree --get commit.gpgsign   # must print false; if not, set it
git add plans/style-index-engine .agent-notes/sie-plan.md
git commit -m "docs(sie): add the style-index-engine brief" -m "Refs: #222"
node -p "new Date().toISOString()"   # journal row 1: the mission start
```

The every-engine baseline is the committed `tests/oracle/svg-conformance/parity-*.json` at `<base>`;
`verdict-diff.mjs` reads it from the ref, so T0 needs no survey. Snapshot the d.ts for T19: run `npm run build`, then
copy `dist/*.d.ts` to `/tmp/sie-base-dts/`.

Re-count the starting state and journal it: `grep -rc "StyleSignatureBasic\." src --include=*.ts | awk -F: '{s+=$2}
END {print s}'` (431 at planning) and `grep -rl "StyleSignatureBasic\|StyleStorage\|style/parser/" tests
--include=*.ts | wc -l` (54).

Batch 0 closes with the README gates. `npm test` and `npm run lint` ran at planning (decisions.md pre-flight).
`typecheck`, `build` and `format:check` run here for the first time on the base.

## Acceptance
- Given the driver has checked out `feature/parity-queue`, when T0 finishes, then `git log -1` is the brief commit and
  journal row 1 holds the start time and both counts.

Observability: N/A. Rollback: Reversible (revert the brief commit).
