# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T3 | Collapse the mission into one commit on the base | inline | branch history | T2 | [x] |

## T3

`<base>` is the mission base sha named in the execution prompt.

1. Tick this table, record each batch's close sha in the journal, and commit. Then
   `git tag unclosed-loop-errors/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit).
   Never `rebase -r`.
3. Verify that `git diff unclosed-loop-errors/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Message in Conventional Commits, lines ≤80: `test(tim): pin unclosed loop errors in nested and mixed blocks`.
   - The body says why: the `!foreach`/`!while` left-open errors were ported in `a65806836`
     (`CodeIteratorForeach.java:72-79`, `CodeIteratorWhile.java:71-77`) with four simple probes; #248's done-when
     names nested and mixed cases and upstream's `vega/preproc` fixtures, now held by `unclosed-loops.test.ts`
     (seven authored error rows, one drawing row, four upstream rows checked as `VegaInputFile` checks them).
   - The footer is `Refs: #248`. Not `Closes`: issues close when the branch merges. End with the harness's
     `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance

- Given the squash, then `git diff unclosed-loop-errors/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`unclosed-loop-errors/pre-squash`).
