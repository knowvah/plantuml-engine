# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T10 | Collapse the mission into one commit on the base | orchestrator | branch history | T9 | [x] |

## T10

`<base>` is the mission base sha named in the execution prompt.

1. Record each batch's close sha in the journal, then run `git tag description-style-queries/pre-squash`.
2. Build one commit with `git commit-tree` from the final tree, with `<base>` as its only parent. Move the branch to it
   with `git merge --ff-only` or `git reset --soft`. Never `rebase -r`.
3. Verify that `git diff description-style-queries/pre-squash HEAD` is empty and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Write the message in Conventional Commits, lines ≤80, for example
   `refactor(description): query merged styles per element as upstream does`.
   - The body explains why: upstream's description images merge their own style query on the entity's builder when
     they draw; the port fell back to the per-diagram theme and lost each element's stereotype tier and every property
     with no theme field, such as a cluster's `Shadowing` (umbrella #222, ruling 2026-11-26; #292 ruling). Name the
     member fixed, the snapshot result, that the caller theme keeps its reach (D4) and that `dist/*.d.ts` did not move.
   - The footer says `Refs: #307`, `Refs: #222`, `Refs: #250`. Not `Closes`: issues close when the branch merges.
   - End with the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance
- Given the squash, then `git diff description-style-queries/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`description-style-queries/pre-squash`).
