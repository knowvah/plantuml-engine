# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T5 | Collapse the mission into one commit on the base | inline | branch history | T4 | [x] |

## T5

`<base>` is the mission base sha named in the execution prompt.

1. Tick this table, record each batch's close sha in the journal, and commit. Then
   `git tag include-walk-bundle-relative/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit). Never
   `rebase -r`.
3. Verify that `git diff include-walk-bundle-relative/pre-squash HEAD` is empty, and that
   `git rev-list --count <base>..HEAD` prints 1.
4. Write the message in Conventional Commits, lines ≤80: `fix(include): skip relative includes inside stdlib files`.
   - The body says why: the walk reads dead `!if` branches, so `Archimate.puml`'s local-testing include failed every async
     render; the jar never resolves a relative include inside a stdlib file, so skipping it loses nothing.
   - It says that targets in the user's own source keep their typed errors.
   - The footer is `Refs: #228`. Not `Closes`: issues close when the branch merges. End with the harness's
     `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance
- Given the squash, then the diff against the tag is empty, and exactly one commit sits on `<base>`.

Observability: N/A. Rollback: Reversible (`include-walk-bundle-relative/pre-squash`).
