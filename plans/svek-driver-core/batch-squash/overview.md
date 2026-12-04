# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T13 | Collapse the mission into one commit on the base | orchestrator | branch history | T12 | [x] |

## T13

`<base>` is the mission base sha named in the execution prompt.

1. Record each batch's close sha in the journal, then run `git tag svek-driver-core/pre-squash`.
2. Build one commit with `git commit-tree` from the final tree, with `<base>` as its only parent. Move the branch to it
   with `git merge --ff-only` or `git reset --soft`. Never `rebase -r`.
3. Verify that `git diff svek-driver-core/pre-squash HEAD` is empty and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Write the message in Conventional Commits, lines ≤80, for example
   `refactor(svek): port the svek driver into core for activity and chen`.
   - The body explains why. Upstream lays out every cuca diagram through one driver (`CucaDiagramFileMakerSvek` →
     `GraphvizImageBuilder` → `DotStringFactory` over `SvekNode`/`SvekEdge`); the port had none in core, and five
     engines carried their own (umbrella #301, ruling 2026-11-26). Name the classes ported, the copies retired, the
     snapshot result, and the step issues filed.
   - The footer says `Refs: #301`. Not `Closes`: issues close when the branch merges.
   - End with the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance
- Given the squash, then `git diff svek-driver-core/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`svek-driver-core/pre-squash`).
