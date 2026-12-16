# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T4 | Collapse the mission into one commit on the base | orchestrator | branch history | T3 | [x] |

## T4

`<base>` is the mission base sha named in the execution prompt.

1. Record each batch's close sha in the journal, then run `git tag license-elk-credit/pre-squash`.
2. Build one commit with `git commit-tree` from the final tree, with `<base>` as its only parent. Move the branch to
   it with `git merge --ff-only` or `git reset --soft`. Never `rebase -r`.
3. Verify that `git diff license-elk-credit/pre-squash HEAD` is empty and `git rev-list --count <base>..HEAD`
   prints 1.
4. Write the message in Conventional Commits, lines ≤80, for example
   `feat(version): credit elk-engine on the license page`.
   - The body explains why: the user ruled on 2026-11-24 (#282) to credit `@knowvah/elk-engine` with the #179
     ruling's line once it replaced elkjs, which #265 did, and to credit nothing for elkjs. Name the position (D1),
     the re-signed rows with their numbers, and the `DIVERGENCES.md` update.
   - The footer says `Refs: #282`, not `Closes`: the issue closes when the branch merges.
   - End with the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance
- Given the squash, then `git diff license-elk-credit/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability is N/A. Rollback is Reversible: the undo target is the base `2b75e2996` (the squash commit's parent);
`license-elk-credit/pre-squash` is the per-task history archive, not an undo target.
