# Squash

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| T18 | One commit on the base | orchestrator | branch history | T17 | [x] |

## T18

`<base>` is the mission base sha named in the execution prompt.

1. Journal each batch's close sha and commit, then `git tag class-style-queries/pre-squash`.
2. Build one commit with `git commit-tree` from the final tree, with `<base>` as its only parent, and move the branch to it
   with `git reset --soft`. Never `rebase -r`.
3. Check that `git diff class-style-queries/pre-squash HEAD` is empty and `git rev-list --count <base>..HEAD` prints 1.
4. Message: `fix(class): query merged styles per element as upstream does` (`refactor` until the review, journal row 55), lines of 80 or less. The body says why: the
   class engine resolved styles once per diagram, so it lost each element's own builder, the declaration order and every
   property without a theme field. Name the members fixed, the residuals and their issues, that the caller theme keeps its
   reach, and that `dist/*.d.ts` did not move. Footer: `Refs: #308`, `Refs: #222` and one `Refs:` per member (not `Closes`),
   then the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push.

## Acceptance
- Given the squash, then the diff against the tag is empty and exactly one commit sits on `<base>`.

Observability: N/A. Rollback: Reversible (`class-style-queries/pre-squash`).
