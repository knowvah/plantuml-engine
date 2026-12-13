# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T22 | Collapse the mission into one commit on the base | orchestrator | branch history | T21 | [x] |

## T22

`<base>` is the mission base sha named in the execution prompt.

1. Record each batch's close sha in the journal, then run `git tag description-svek-driver/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit). Never
   `rebase -r`.
3. Verify that `git diff description-svek-driver/pre-squash HEAD` is empty, and that
   `git rev-list --count <base>..HEAD` prints 1.
4. Write the message in Conventional Commits, lines ≤80, for example
   `refactor(description): lay out through the core svek driver`.
   - The body explains why: upstream lays out every cuca diagram through one driver, and description kept its own DOT
     build and read-back (umbrella #301, ruling 2026-11-26).
   - Name the core arms ported, the files retired, the members closed, and the snapshot and survey results.
   - The footer is `Refs: #335`. Not `Closes`: issues close when the branch merges.
   - End with the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance
- Given the squash, then `git diff description-svek-driver/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`description-svek-driver/pre-squash`).
