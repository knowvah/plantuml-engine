# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, record the start, snapshot the d.ts | orchestrator | this brief | none | [x] |

## T0

`<base>` is the mission base sha named in the execution prompt.

```sh
git status --porcelain   # only plans/svek-driver-core/ and .agent-notes/sdc-plan.md may appear
git branch --show-current   # must print feature/parity-queue
git config --worktree --get commit.gpgsign   # must print false; if not, set it
git add plans/svek-driver-core .agent-notes/sdc-plan.md
git commit -m "docs(sdc): add the svek-driver-core brief" -m "Refs: #301"
node -p "new Date().toISOString()"   # journal row 1: the mission start
```

The every-engine baseline is the committed `tests/oracle/svg-conformance/parity-*.json` at `<base>`;
`verdict-diff.mjs` reads it from the ref, so T0 needs no survey. Snapshot the d.ts for T12: run `npm run build`, then
copy `dist/*.d.ts` to `/tmp/sdc-base-dts/`.

Re-count the starting state and journal it:
- this layer's forks per engine in `tests/architecture/cuca-fork-pin.json` (planning: `SvekEdge` 23, `SvekResult` 8,
  `Bibliotekon` 4; the class list is in the task contract's batch close);
- `grep -rlE "@see[^\n]*\b(GraphvizImageBuilder|CucaDiagramFileMakerSvek|DotStringFactory|SvekNode|SvekEdge|SvekResult|Bibliotekon)\b" src/diagrams/<engine> | wc -l`
  for `activity-legacy cheneer state description class` (planning: 12, 9, 13, 6, 20);
- `ls -d oracle/goldens/{activity-legacy,cheneer}/*/ | wc -l` (planning: 225, 66) and
  `ls test-results/dot-cache/{activity,state,class,component,usecase} | wc -l`. If the cache is missing, run
  `npm run svg:survey` once now: T1's snapshot needs it.

Batch 0 closes with the README gates. `npm test` and `npm run lint` ran at planning (decisions.md pre-flight).
`typecheck`, `build` and `format:check` run here for the first time on the base.

## Acceptance
- Given the driver has checked out `feature/parity-queue`, when T0 finishes, then `git log -1` is the brief commit and
  journal row 1 holds the start time and the counts.

Observability: N/A. Rollback: Reversible (revert the brief commit).
