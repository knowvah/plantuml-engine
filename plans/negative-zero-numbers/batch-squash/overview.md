# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T4 | Collapse the mission into one commit on the base | inline | branch history | T3 | [x] |

## T4

`<base>` is the mission base sha named in the execution prompt.

1. Tick this table, record each batch's close sha in the journal, and commit. Then
   `git tag negative-zero-numbers/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit). Never
   `rebase -r`.
3. Verify that `git diff negative-zero-numbers/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Message in Conventional Commits, lines ≤80: `fix(svg): print 0, not -0, for a number that rounds to zero`.
   - The body says why: upstream's `trimZeros` returns `0` for a value that rounds to zero from below, and ours was the
     older version; the comparer treats the two as equal, so the refusal sweep now checks the bytes. It also says how many
     renders changed and that no survey row did.
   - The footer is `Refs: #234`. Not `Closes`: issues close when the branch merges. End with the harness's
     `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance

- Given the squash, then `git diff negative-zero-numbers/pre-squash HEAD` is empty, and exactly one commit sits on `<base>`.

Observability: N/A. Rollback: Reversible (`negative-zero-numbers/pre-squash`).
