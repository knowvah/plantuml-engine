# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T3 | Collapse the mission into one commit on the base | inline | branch history | T2 | [x] |

## T3

`<base>` is the mission base sha named in the execution prompt.

1. Tick this table, record each batch's close sha in the journal, and commit. Then
   `git tag empty-nested-signoff/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit). Never
   `rebase -r`.
3. Verify that `git diff empty-nested-signoff/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Message in Conventional Commits, lines ≤80: `docs(divergences): accept the json empty-nested residue`.
   - The body says why: the #229 ruling accepts the Smetana against graphviz delta, and no code changes.
   - It says the last 1 px was not isolated to a source.
   - The footer is `Refs: #229`. Not `Closes`: issues close when the branch merges. End with the harness's
     `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance

- Given the squash, then `git diff empty-nested-signoff/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`empty-nested-signoff/pre-squash`).
