# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T5 | Collapse the mission into one commit on the base | inline | branch history | T4 | [x] |

## T5

`<base>` is the mission base sha named in the execution prompt.

1. Tick this table, record each batch's close sha in the journal, and commit. Then
   `git tag else-when-colour/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit). Never
   `rebase -r`.
3. Verify that `git diff else-when-colour/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Message in Conventional Commits, lines ≤80: `fix(activity): colour if branches from their parens arrow`.
   - The body says why: `Branch#getInColor` had its parens step in the horizontal `elseif` builder only, so a two-branch
     `else` and a vertical `elseif` lost their colour. One function now serves the three builders.
   - The footer is `Refs: #230`. Not `Closes`: issues close when the branch merges. End with the harness's
     `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance

- Given the squash, then `git diff else-when-colour/pre-squash HEAD` is empty, and exactly one commit sits on `<base>`.

Observability: N/A. Rollback: Reversible (`else-when-colour/pre-squash`).
