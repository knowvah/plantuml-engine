# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T5 | Collapse the mission into one commit on the base | inline | branch history | T4 | [x] |

## T5

`<base>` is the mission base sha named in the execution prompt.

1. Tick this table, record each batch's close sha in the journal, and commit. Then
   `git tag swimlane-keyword/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit). Never
   `rebase -r`.
3. Verify that `git diff swimlane-keyword/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Message in Conventional Commits, lines ≤80: `feat(activity): port the swimlane keyword`.
   - The body says why: `swimlane NAME [as LABEL]` had no command here and drew an error page. Both spellings now go
     through one port of `ActivityDiagram3#swimlane`, which also gives the `|...|` form its two-colour gradients, its
     trailing `;` and its title line breaks. It says why the keyword is matched in steps: the literal pattern hangs on a
     long line.
   - The footer is `Refs: #231`. Not `Closes`: issues close when the branch merges. End with the harness's
     `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance

- Given the squash, then `git diff swimlane-keyword/pre-squash HEAD` is empty, and exactly one commit sits on `<base>`.

Observability: N/A. Rollback: Reversible (`swimlane-keyword/pre-squash`).
