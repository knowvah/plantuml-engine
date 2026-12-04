# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, record the start, snapshot the d.ts | orchestrator | this brief | none | [x] |

## T0

`<base>` is the mission base sha named in the execution prompt.

```sh
git status --porcelain   # only plans/cuca-model-class/ and .agent-notes/cmc-plan.md may appear
git branch --show-current   # must print feature/parity-queue
git config --worktree --get commit.gpgsign   # must print false; if not, set it
git add plans/cuca-model-class .agent-notes/cmc-plan.md
git commit -m "docs(cmc): add the cuca-model-class brief" -m "Refs: #311"
node -p "new Date().toISOString()"   # journal row 1: the mission start
```

The every-engine baseline is the committed `tests/oracle/svg-conformance/parity-*.json` at `<base>`;
`verdict-diff.mjs` reads it from the ref, so T0 needs no survey. Snapshot the d.ts for T12: run `npm run build`, then
copy `dist/*.d.ts` to `/tmp/cmc-base-dts/`.

Re-count the starting state and journal it:
- the class forks of this layer in `tests/architecture/cuca-fork-pin.json` (29 in 24 files at planning);
- `grep -rlE "classifierIndex|activeNamespace|namespaceStack|togetherStack|creationCounter|state\.lastEntity|tipGroupsSeen|namespaceSeparator|intermediatePackages" src/diagrams/class | wc -l`
  (34 at planning);
- `ls test-results/dot-cache/{class,object,unknown} | wc -l`. If the cache is missing, run `npm run svg:survey` once
  now: T3's snapshot needs it.

Batch 0 closes with the README gates. `npm test` and `npm run lint` ran at planning (decisions.md pre-flight).
`typecheck`, `build` and `format:check` run here for the first time on the base.

## Acceptance
- Given the driver has checked out `feature/parity-queue`, when T0 finishes, then `git log -1` is the brief commit and
  journal row 1 holds the start time and the three counts.

Observability: N/A. Rollback: Reversible (revert the brief commit).
