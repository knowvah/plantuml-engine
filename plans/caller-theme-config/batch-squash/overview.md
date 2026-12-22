# Squash

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| T12 | One commit on the base | orchestrator | branch history | T11 | [x] |

## T12

`<base>` is the mission base sha named in the execution prompt.

1. Journal each batch's close sha and commit, then `git tag caller-theme-config/pre-squash`.
2. Build one commit with `git commit-tree` from the final tree, with `<base>` as its only parent, and move the branch to it
   with `git reset --soft`. Never `rebase -r`.
3. Check that `git diff caller-theme-config/pre-squash HEAD` is empty and `git rev-list --count <base>..HEAD` prints 1.
4. Message: `feat(theme): apply a caller theme as config after @startuml`, lines of 80 or less. The body says why: a caller
   theme was merged over the document's own styling and needed a second set of readers in three engines; as config lines it
   ranks where upstream's `--theme` does. Name D3's pairing, the unmapped fields, and that `dist/*.d.ts` did not move.
   Footer: `Refs: #312` and `Refs: #222` (not `Closes`), then the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push.

## Acceptance
- Given the squash, then the diff against the tag is empty and exactly one commit sits on `<base>`.

Observability: N/A. Rollback: Reversible (`caller-theme-config/pre-squash`).
