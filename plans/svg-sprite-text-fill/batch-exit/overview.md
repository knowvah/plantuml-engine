# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T2 | Prove what moved, notes, summary | inline | `planning/next-missions.md`, `.agent-notes/`, `plans/svg-sprite-text-fill/`, `tests/oracle/svg-conformance/parity-*.json` | T1 | [x] |

## T2

1. `npx tsx plans/svg-sprite-text-fill/measurements/render-hash.mts /tmp/stf-after.json`, then
   `diff /tmp/stf-base.json /tmp/stf-after.json`. Expected: only the new `tests/fixtures/svg-sprite-text-fill/` rows
   (absent from the base). Any other moved row: render it against its oracle, journal its diff count before and after.
   A lost conformant row or pinned golden is stop 1. Re-create the base file from `<base>` in a `/tmp` checkout
   (`git worktree add /tmp/stf-base <base>`, symlink `tests/corpus`) if `/tmp` was cleared: the script renders the
   `src/` beside it and `<base>` predates it, so copy it into the worktree's `plans/svg-sprite-text-fill/measurements/`
   and run that copy from `/tmp/stf-base` (amended 2026-12-15, review: its `[root]` argument moves only the `.puml`
   reads, so pointing the main checkout's copy at the worktree would hash the changed `src/`).
2. `npm run svg:survey`, in the background, then
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`. Exit 1 = a loss (stop 1). If a
   `parity-*.json` differs only in `generatedAt`, restore it.
3. Grep `src/` and `DIVERGENCES.md` for other text that says an unfilled sprite text draws white, and correct it.
4. Add `.agent-notes/stf-<topic>.md` only for something this brief does not say.
5. Add a `svg-sprite-text-fill (stf)` section at the top of the mission list in `planning/next-missions.md`, in the
   form of its neighbours, naming any filed follow-ons.
6. Run the README gates.
7. Tick "Done when" and the batch table, and add a `## Summary (<date>)` section to the README.
8. Commit: `docs(stf): close out svg-sprite-text-fill`, footer `Refs: #239`.

## Acceptance

- Given the final tree, when hashed, then no row outside `tests/fixtures/svg-sprite-text-fill/` differs from the base,
  or each that does is journaled with its before/after diff count and none lost its bar.
- Given the survey, when `verdict-diff.mjs <base>` runs, then it exits 0.
- Given the README, when read, then every "Done when" box is ticked.

Observability: N/A. Rollback: Reversible.
