# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T4 | Check the d.ts, comment on #290, write the summary | orchestrator | this brief | T3 | [x] |

## T4

1. If any `src/` change landed after batch 2's close survey, rerun the survey and `verdict-diff.mjs <base>`: 0 lost in
   every engine. Otherwise batch 2's close stands; journal that.
2. `npm run build`, then compare `dist/*.d.ts` with `/tmp/lta-base-dts`: no change (stop condition 5).
3. Write `plans/license-theme-authors/issue-comment.md` and post it
   (`gh issue comment 290 --body-file plans/license-theme-authors/issue-comment.md`):
   - the year and the test that holds it;
   - the four credit lines, quoted, with where each URL came from (D2), marked as Claude's wording and the user's to
     change;
   - the three re-signed rows, before (163 / 197) and after, and the new page size;
   - that the issue stays open until the branch merges (`Refs`, not `Closes`).
   State only what is already true when you post. Do not put a `plans/<name>/README.md` path in it.
4. Add a "Mission summary" to the README (tasks, pre-squash shas, row numbers, D2 flagged for review), tick the
   batches, run the README gates, commit.

## Acceptance
- Given the final tree, then every engine shows 0 lost against `<base>`, `dist/*.d.ts` is unchanged, and #290 carries
  the summary comment.
- Given the authored ratchet, then the three license rows are re-signed and every other row is unchanged.

Observability N/A — no new observable operations. Rollback Reversible.
