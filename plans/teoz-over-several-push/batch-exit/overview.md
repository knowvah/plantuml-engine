# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T3 | Prove what moved, file the group gap, notes, summary | inline | `planning/next-missions.md`, `.agent-notes/`, `plans/teoz-over-several-push/`, `tests/oracle/svg-conformance/parity-*.json`, comment-only fixes in touched `src/diagrams/sequence/` files | T2 | [x] |

## T3

1. **Render hashes.** Run `npx tsx plans/teoz-over-several-push/measurements/render-hash.mts /tmp/tosp-after.json`,
   then `diff /tmp/tosp-base.json /tmp/tosp-after.json`.
   - Expected: only the new `tests/fixtures/teoz-over-several-push/` rows, which are absent from the base.
   - For any other row that moved, render it against its oracle and journal its diff count before and after. A lost
     conformant row or pinned golden is stop 1.
   - If `/tmp` was cleared, re-create the base file from `<base>` in a `/tmp` checkout:
     `git worktree add /tmp/tosp-base <base>`, then symlink `tests/corpus`. The script renders the `src/` beside it,
     and `<base>` predates the script, so copy it into the worktree's `plans/teoz-over-several-push/measurements/`
     and run that copy from `/tmp/tosp-base`.
2. **Survey.** Run `npm run svg:survey` in the background, then
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`. Exit 1 = a loss (stop 1). If a
   `parity-*.json` differs only in `generatedAt`, restore it. A `conformant -> timeout` under load is re-surveyed per
   engine (`npx jiti scripts/svg-parity-survey.ts <type> --out …`) before it counts as a finding.
3. **File the group gap.** Run `scripts/oracle-render.sh` on the three rows in `measurements/side/` again, measure them
   with `row-diffs.mts`, and read the mechanism in the Java before filing: `GroupingTile#getMinX`/`getMaxX` over its
   children, and the `&` tile's `YGauge` after a group (`YGauge.createParallel`, `GroupingTile`). Per the filing
   rules (`.claude/issue-queue-custom/README.md`):
   - Search open issues for `GroupingTile` and `teoz` first. If an issue already covers it, comment on that one
     instead of filing a twin.
   - Otherwise file one `parity`, `queue:ready` issue: "Teoz: a `&` tile after a group is placed below it and not
     pushed clear of its notes". Give the three repros with their jar/port widths and heights, the `file:line` of
     the upstream reads, and the port's `otherChild` (`sequence-layout-parallel-disjoint.ts`).
   - Journal the issue number.
4. **Stale text.** Grep `src/diagrams/sequence/` and `DIVERGENCES.md` for text that still says a note over several
   participants has no footprint or anchor, and correct it. Also correct the stale `RealMin.java:81-85` cites (the
   method is `:77-81` at the pin) in `sequence-layout-participant-constraints.ts`,
   `sequence-layout-parallel-disjoint.ts` and `src/core/real/RealMin.ts`. All of these are comment-only changes.
5. **Notes.** Add `.agent-notes/tosp-<topic>.md` only for something this brief does not say.
6. **Mission list.** Add a `teoz-over-several-push (tosp)` section at the top of the mission list in
   `planning/next-missions.md`, in the form of its neighbours, naming the filed follow-on.
7. **Gates.** Run the README gates.
8. **Close the README.** Tick "Done when" and the batch table, and add a `## Summary (<date>)` section to the README.
9. **Commit:** `docs(tosp): close out teoz-over-several-push`, footer `Refs: #268`.

## Acceptance

- Given the final tree, when hashed, then no row outside `tests/fixtures/teoz-over-several-push/` differs from the
  base, or each one that does is journaled with its before/after diff count, and none lost its bar.
- Given the survey, when `verdict-diff.mjs <base>` runs, then it exits 0.
- Given the group gap, when T3 ends, then an issue (new or existing) carries its measurements and the journal names
  it.
- Given the README, when read, then every "Done when" box is ticked.

Observability: N/A. Rollback: Reversible.
