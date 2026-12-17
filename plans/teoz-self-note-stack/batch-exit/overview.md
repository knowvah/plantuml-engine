# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T3 | Prove what moved, notes, summary | inline | `planning/next-missions.md`, `.agent-notes/`, `plans/teoz-self-note-stack/`, `tests/oracle/svg-conformance/parity-*.json` | T2 | [x] |

## T3

1. `npx tsx plans/teoz-self-note-stack/measurements/render-hash.mts /tmp/tsn-after.json`, then
   `diff /tmp/tsn-base.json /tmp/tsn-after.json`. Expected: only the new `tests/fixtures/teoz-self-note-stack/` rows,
   which are absent from the base. For any other row that moved, render it against its oracle and journal its diff
   count before and after. A lost conformant row or pinned golden is stop 1. If `/tmp` was cleared, re-create the base
   file from `<base>` in a `/tmp` checkout: `git worktree add /tmp/tsn-base <base>`, then symlink `tests/corpus`. The
   script renders the `src/` beside it, and `<base>` predates the script. So copy it into the worktree's
   `plans/teoz-self-note-stack/measurements/` and run that copy from `/tmp/tsn-base`.
2. `npm run svg:survey`, in the background, then
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`. Exit 1 = a loss (stop 1). If a
   `parity-*.json` differs only in `generatedAt`, restore it.
3. Grep `src/diagrams/sequence/` and `DIVERGENCES.md` for any other text that still says a self note anchors on the
   bare loop, and correct it.
4. Add `.agent-notes/tsn-<topic>.md` only for something this brief does not say.
5. Add a `teoz-self-note-stack (tsn)` section at the top of the mission list in `planning/next-missions.md`, in the
   form of its neighbours, naming any filed follow-ons.
6. Run the README gates.
7. Tick "Done when" and the batch table, and add a `## Summary (<date>)` section to the README.
8. Commit: `docs(tsn): close out teoz-self-note-stack`, footer `Refs: #240`.

## Acceptance

- Given the final tree, when hashed, then no row outside `tests/fixtures/teoz-self-note-stack/` differs from the base,
  or each one that does is journaled with its before/after diff count, and none lost its bar.
- Given the survey, when `verdict-diff.mjs <base>` runs, then it exits 0.
- Given the README, when read, then every "Done when" box is ticked.

Observability: N/A. Rollback: Reversible.
