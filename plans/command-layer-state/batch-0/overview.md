# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, record the start, snapshot the d.ts | orchestrator | this brief | none | [x] |

## T0

`<base>` is the mission base sha named in the execution prompt.

```sh
git status --porcelain      # only plans/command-layer-state/ may appear
git branch --show-current   # must print feature/parity-queue
git config --worktree --get commit.gpgsign   # must print false; if not, set it
git add plans/command-layer-state
git commit -m "docs(clst): add the command-layer-state brief" -m "Refs: #300"
node -p "new Date().toISOString()"   # journal row 1: the mission start
npm run build && mkdir -p /tmp/clst-base-dts && cp dist/*.d.ts /tmp/clst-base-dts/
npx jiti plans/error-trace-umlsource/measurements/listing-probe.mts /tmp/clst-listing-base.json
```

Journal: the listing probe's verdict counts; `ls test-results/dot-cache/state | wc -l` (if the cache is missing, run
`npm run svg:survey` once now, because T1's snapshot needs it); the state row counts in
`tests/oracle/svg-conformance/parity-state.json`.

The every-engine baseline is the committed `parity-*.json` at `<base>`; `verdict-diff.mjs` reads it from the ref. Batch 0
closes with the README gates. The planning results are in decisions.md, "Pre-flight".

## Acceptance
- Given the driver has checked out `feature/parity-queue`, when T0 finishes, then `git log -1` is the brief commit and
  journal row 1 holds the start time and the counts.
- Given the base build, then `/tmp/clst-base-dts/` holds every `dist/*.d.ts` file.

Observability: N/A — no new observable operations. Rollback: Reversible (revert the brief commit).
