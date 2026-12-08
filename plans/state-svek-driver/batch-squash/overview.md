# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T15 | Collapse the mission into one commit on the base | orchestrator | branch history | T14 | [x] |

## T15

`<base>` is the mission base sha named in the execution prompt.

1. Record each batch's close sha in the journal, then run `git tag state-svek-driver/pre-squash`.
2. Build one commit with `git commit-tree` from the final tree, with `<base>` as its only parent. Move the branch to it
   with `git merge --ff-only` or `git reset --soft`. Never `rebase -r`.
3. Verify that `git diff state-svek-driver/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Write the message in Conventional Commits, lines ≤80, for example
   `refactor(state): lay state out through the core svek driver`.
   - The body explains why. Upstream lays out every cuca diagram through one driver, and state kept its own DOT build
     and passes (umbrella #301, ruling 2026-11-26).
   - Name the core classes ported, the two port-only seams and their retiring issues, the state files retired, the
     members closed, and the snapshot and survey results.
   - The footer is `Refs: #334`. Not `Closes`: issues close when the branch merges.
   - End with the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance
- Given the squash, then `git diff state-svek-driver/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`state-svek-driver/pre-squash`).
