# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T9 | Collapse the mission into one commit on the base | inline | branch history | T8 | [x] |

## T9

`<base>` is the mission base sha named in the execution prompt.

1. Tick this table, record each batch's close sha in the journal, and commit. Then
   `git tag include-resolution/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit). Never
   `rebase -r`.
3. Verify that `git diff include-resolution/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Message in Conventional Commits, lines ≤80: `fix(include): resolve includes as upstream's path system does`.
   - The body says why, member by member: the port had no current folder, remembered an include by its written name, and
     requested computed names as if they were literal. It gives the three probe counts before and after.
   - `BREAKING CHANGE:` a relative include inside an included file is looked up, and requested from the fetcher, by its
     path from the diagram's folder (`lib/b.iuml`, not `b.iuml`).
   - Then `Refs: #237, #247, #241, #352`. Not `Closes`: issues close when the branch merges. End with the harness's
     `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance

- Given the squash, then `git diff include-resolution/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`include-resolution/pre-squash`).
