# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T15 | Collapse the mission into one commit on the base | orchestrator | branch history | T14 | [x] |

## T15

`<base>` is the mission base sha named in the execution prompt.

1. Record each batch's close sha in the journal, commit, then run `git tag command-layer-state/pre-squash`.
2. Build one commit with `git commit-tree` from the final tree, with `<base>` as its only parent. Move the branch to it
   with `git reset --soft`. Never `rebase -r`.
3. Verify that `git diff command-layer-state/pre-squash HEAD` is empty and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Write the message in Conventional Commits, lines ≤80, for example
   `refactor(state): parse state through the core command factory`.
   - The body explains why. Upstream's factory searches registered command classes; the port's state engine kept its own
     regex table and pending machines, so one upstream command became one defect per engine (umbrella #300, ruling
     2026-11-26). Name the snapshot result, the forks retired, the sources that now match the jar, the issues filed.
   - The footer says `Refs: #300` and `Refs: #291`. Not `Closes`: issues close when the branch merges.
   - End with the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance
- Given the squash, then `git diff command-layer-state/pre-squash HEAD` is empty, and exactly one commit sits on `<base>`.

Observability: N/A — no new observable operations. Rollback: Reversible (`command-layer-state/pre-squash`).
