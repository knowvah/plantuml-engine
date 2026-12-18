# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T2 | Prove nothing else moved, comment on #276, notes, summary | inline | `plans/legacy-activity-hidden-extent/`, `.agent-notes/` | T1 | [x] |

## T2

1. **Nothing in `src/` moved.** `git diff <base> --stat -- src/ docs/catalog.md` prints nothing. The survey is not
   needed: no renderer changed, so no `parity-*.json` can move. Journal that reasoning.
2. **Issue comment.** On #276, post a comment (`gh issue comment 276 --body-file <tmp>`) with:
   - the mechanism and where it was fixed (#334, `src/core/svek/SvekResult.ts:201-222`, `SvekResult.java:84,97`,
     `LimitFinder.java:79`);
   - the README's starting-state table (HEAD vs pre-fix);
   - the 8 new ZERO rows, and that the issue closes when `feature/parity-queue` merges.
   Do not put a `plans/<x>/README.md` path in this comment: the driver greps comments for one.
3. **Notes.** Write `.agent-notes/` only for a novel finding. The pre-fix worktree needing ELK off (that tree imports
   `elkjs`) is already in the README, so it needs no note.
4. **Summary.** Append a `## Summary (<date>)` to the README: tasks done, rows added, gates, follow-ons (expected:
   none). Tick the batch checkboxes.

## Acceptance
- Given T1 landed, when `git diff <base> --stat -- src/` runs, then it is empty.
- Given the comment was posted, when `gh issue view 276 --comments` runs, then the last comment lists the 8 rows.

Observability: N/A. Rollback: Reversible.
