# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T5 | Collapse the mission into one commit on the base | orchestrator | branch history | T4 | [x] |

## T5

`<base>` is the mission base sha named in the execution prompt.

1. Record each batch's close sha in the journal, commit, then run `git tag license-theme-authors/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit; or
   the form the execution prompt gives). Never `rebase -r`.
3. Verify that `git diff license-theme-authors/pre-squash HEAD` is empty and `git rev-list --count <base>..HEAD`
   prints 1.
4. Write the message in Conventional Commits, lines ≤80, for example
   `feat(version): credit every core-theme author on the license page`.
   - The body explains why: the user ruled on 2026-11-24 (#179, #290) that the year follows upstream and that every
     core-theme author is credited. Name the year test, the re-signed rows with their numbers, and `DIVERGENCES.md`.
   - The footer says `Refs: #290`, not `Closes`: the issue closes when the branch merges.
   - End with the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance
- Given the squash, then `git diff license-theme-authors/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability is N/A. Rollback is Reversible: the undo target is `<base>`; the tag only keeps the per-task history.
