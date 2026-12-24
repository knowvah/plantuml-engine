# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T13 | Collapse the mission into one commit on the base | orchestrator | branch history | T12 | [x] |

## T13

`<base>` is the mission base sha named in the execution prompt.

1. Record each batch's close sha in the journal, tick this row, commit, then `git tag core-skin-param/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit). Never
   `rebase -r`.
3. Verify that `git diff core-skin-param/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD` prints 1.
4. Write the message in Conventional Commits, lines ≤80, for example
   `refactor(core): move thirteen engines onto one SkinParam`.
   - The body explains why: upstream has one `SkinParam`, and a fix to one copy did not reach the others.
   - Name what changed for a user: the blank line of an unknown sprite, `skinparam guillemet`, `hyperlinkUnderline false`.
   - The footer is `Refs: #350`. Not `Closes`: issues close when the branch merges.
   - End with the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance
- Given the squash, then `git diff core-skin-param/pre-squash HEAD` is empty, and exactly one commit sits on `<base>`.

Observability: N/A. Rollback: Reversible (`core-skin-param/pre-squash`).
