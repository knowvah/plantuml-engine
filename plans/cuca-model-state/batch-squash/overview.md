# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T12 | Collapse the mission into one commit on the base | orchestrator | branch history | T11 | [x] |

## T12

`<base>` is the mission base sha named in the execution prompt.

1. Record each batch's close sha in the journal, then run `git tag cuca-model-state/pre-squash`.
2. Build one commit with `git commit-tree` from the final tree, with `<base>` as its only parent. Move the branch to it
   with `git merge --ff-only` or `git reset --soft`. Never `rebase -r`.
3. Verify that `git diff cuca-model-state/pre-squash HEAD` is empty and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Write the message in Conventional Commits, lines ≤80, for example
   `refactor(state): move the state engine onto the core cuca model`.
   - The body explains why. Upstream's state commands drive `StateDiagram extends CucaDiagram`; the port's state
     engine kept its own scope stack, name resolution, creation counter and hide fold, so one upstream mechanism
     became one issue per engine (umbrella #299, ruling 2026-11-26). Name the AST snapshot result, the forks retired
     (19 → 0), #274's outcome, and the step issues filed.
   - The footer says `Refs: #299` (and `Refs: #274` if T6 fixed it). Not `Closes`: issues close when the branch merges.
   - End with the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance
- Given the squash, then `git diff cuca-model-state/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`cuca-model-state/pre-squash`).
