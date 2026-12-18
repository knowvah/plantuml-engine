# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, record the start, check the rows, snapshot the d.ts | orchestrator | this brief | — | [x] |

## T0

`<base>` is the mission base sha named in the execution prompt.

```sh
git status --porcelain   # only plans/license-theme-authors/ may appear
git branch --show-current   # must print feature/parity-queue
git config --worktree --get commit.gpgsign   # must print false; if not, set it
git add plans/license-theme-authors
git commit -m "docs(lta): add the license-theme-authors brief"
node -p "new Date().toISOString()"   # journal row 1: the mission start
npx vitest run tests/unit/version tests/oracle/svg-conformance/utility.diff-baseline.ratchet.test.ts
grep -o "Copyright 20[^<]*" tests/fixtures/utility/cov-licen*.svg   # three times 2009-2027
npm run build && mkdir -p /tmp/lta-base-dts && cp dist/*.d.ts /tmp/lta-base-dts/
npm run format:check
```

Journal the test counts and the three license rows' `diffCount` / `weightedScore` (163 / 197 at planning). A different
value is a finding to journal before T1 changes anything.

Batch 0 closes when these pass. `npm test`, `lint` and `typecheck` were green on this tree at planning; rerun them
only if `<base>` is not `382e6b294`. The every-engine baseline is the committed `parity-*.json` at `<base>`, which
`verdict-diff.mjs` reads from the ref.

## Acceptance
- Given the driver has checked out `feature/parity-queue`, when T0 finishes, then `git log -1` is the brief commit and
  journal row 1 holds the start time.
- Given the base tree, when the version tests and the authored ratchet run, then both pass and the journal holds their
  counts and the three license rows' numbers.

Observability is N/A: there are no new observable operations. Rollback is Reversible (revert the brief commit).
