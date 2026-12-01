# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, record the start, snapshot the d.ts | orchestrator | this brief | none | [x] |

## T0

`<base>` is the mission base sha named in the execution prompt.

```sh
git status --porcelain   # only plans/description-style-queries/ and .agent-notes/dsq-plan.md may appear
git branch --show-current   # must print feature/parity-queue
git config --worktree --get commit.gpgsign   # must print false; if not, set it
git add plans/description-style-queries .agent-notes/dsq-plan.md
git commit -m "docs(dsq): add the description-style-queries brief" -m "Refs: #307"
node -p "new Date().toISOString()"   # journal row 1: the mission start
```

The every-engine baseline is the committed `tests/oracle/svg-conformance/parity-*.json` at `<base>`;
`verdict-diff.mjs` reads it from the ref, so T0 needs no survey. Snapshot the d.ts: run `npm run build`, then copy
`dist/*.d.ts` to `/tmp/dsq-base-dts/`.

Re-count the starting state and journal it:
- the theme reads in `src/diagrams/description` (the task contract's batch-close one-liner; 144 at planning);
- `grep -c "" src/core/style-cascade-description.ts` (39 at planning);
- `ls test-results/dot-cache/{component,usecase,c4} | wc -l` (276 + 94 + 11 rows at planning). If the cache is
  missing, run `npm run svg:survey` once now: T2's snapshot needs it.

Batch 0 closes with the README gates. `npm test` and `npm run lint` ran at planning (decisions.md pre-flight);
`typecheck`, `build` and `format:check` run here on the base.

## Acceptance
- Given the driver has checked out `feature/parity-queue`, when T0 finishes, then `git log -1` is the brief commit and
  journal row 1 holds the start time and the three counts.

Observability: N/A. Rollback: Reversible (revert the brief commit).
