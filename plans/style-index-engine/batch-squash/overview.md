# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T20 | Collapse the mission into one commit on the base | orchestrator | branch history | T19 | [ ] |

## T20

`<base>` is the mission base sha named in the execution prompt.

1. Record each batch's close sha in the journal, then run `git tag style-index-engine/pre-squash`.
2. Build one commit with `git commit-tree` from the final tree, with `<base>` as its only parent. Move the branch to it
   with `git merge --ff-only` or `git reset --soft`. Never `rebase -r`.
3. Verify that `git diff style-index-engine/pre-squash HEAD` is empty and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Write the message in Conventional Commits, lines ≤80, for example
   `refactor(style): port upstream's StyleIndex engine and StyleQueries`.
   - The body explains why. Upstream replaced the linear-scan `StyleStorage`/`StyleSignatureBasic` engine with a
     trie-backed `StyleIndex`, a raw parser and the `StyleQueries` constants (`c9d62097ff5`, `8a92b93099e`), then
     made style errors point at their own line and `Shadowing` boolean (`96380842043`). Name the gates, the
     `cov-err-style` rows, the Stereogroup members, and the step issues filed.
   - The footer says `Refs: #222`, plus `Refs: #221, #245`. Not `Closes`: issues close when the branch merges.
   - End with the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance
- Given the squash, then `git diff style-index-engine/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`style-index-engine/pre-squash`).
