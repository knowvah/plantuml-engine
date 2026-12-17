# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T2 | Notes, close-out, summary | inline | `planning/next-missions.md`, `.agent-notes/`, `plans/unclosed-loop-errors/` | T1 | [x] |

## T2

1. `git diff <base> -- src/` must be empty (or confined to a journaled stop-1 fix in `src/core/tim/iterator/`).
   `npm run build`, then `diff -r /tmp/ule-base-dts/ dist/` over the `*.d.ts` files: no change.
2. `plans/unclosed-loop-errors/measurements/fixtures/` is empty after T1's `git mv`; remove the directory.
3. Grep `src/`, `DIVERGENCES.md` and `docs/` for text that says an unclosed `!foreach`/`!while` is tolerated or
   unreported, and correct it.
4. Add `.agent-notes/ule-<topic>.md` only for something this brief does not say.
5. Add an `unclosed-loop-errors (ule)` section at the top of the mission list in `planning/next-missions.md`, in the
   form of its neighbours, naming any filed follow-ons.
6. Run the README gates.
7. Tick "Done when" and the batch table, and add a `## Summary (<date>)` section to the README.
8. Commit: `docs(ule): close out unclosed-loop-errors`, footer `Refs: #248`.

## Acceptance

- Given the final tree, when diffed against `<base>`, then nothing under `src/` changed and `dist/*.d.ts` is unchanged.
- Given the README, when read, then every "Done when" box is ticked.

Observability: N/A. Rollback: Reversible.
