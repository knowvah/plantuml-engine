# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T12 | Collapse the mission into one commit on the base | orchestrator | branch history | T11 | [x] |

## T12

`<base>` is the mission base sha named in the execution prompt.

1. Record each batch's close sha in the journal, then run `git tag state-style-queries/pre-squash`.
2. Build one commit with `git commit-tree` from the final tree, with `<base>` as its only parent. Move the branch to it
   with `git merge --ff-only` or `git reset --soft`. Never `rebase -r`.
3. Verify that `git diff state-style-queries/pre-squash HEAD` is empty and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Write the message in Conventional Commits, lines ≤80, for example
   `refactor(state): query merged styles per element as upstream does`.
   - The body explains why: upstream's state images merge their own style query when they draw; the port resolved
     styles once into the theme and lost the element's stereotype, declaration order and every property with no theme
     field (umbrella #222, ruling 2026-11-26; #292 ruling). Name the members fixed, the snapshot result, that the
     caller theme keeps its reach (D4) and that `dist/*.d.ts` did not move.
   - The footer says `Refs: #306`, `Refs: #222` and one `Refs:` per member. Not `Closes`: issues close when the branch
     merges.
   - End with the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance
- Given the squash, then `git diff state-style-queries/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`state-style-queries/pre-squash`).
