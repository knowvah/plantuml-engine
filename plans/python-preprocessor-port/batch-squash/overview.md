# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T27 | Collapse the mission into one commit on the base | orchestrator | branch history | T26 | [x] |

## T27

`<base>` is the mission base sha named in the execution prompt.

1. Record each batch's close sha in the journal, then run `git tag python-preprocessor-port/pre-squash`.
2. Build one commit with `git commit-tree` from the final tree, with `<base>` as its only parent. Move the branch to it
   with `git merge --ff-only` or `git reset --soft`. Never `rebase -r`.
3. Verify that `git diff python-preprocessor-port/pre-squash HEAD` is empty, and that
   `git rev-list --count <base>..HEAD` prints 1.
4. Message in Conventional Commits, lines ≤80, e.g. `feat(tim): run python preprocessor lines as the jar does`.
   - The body explains why: since `0537b558644` upstream runs a `!` line the legacy preprocessor does not own as
     Python, in its own interpreter `sanskrit`; the port routed those lines but ran them as legacy (#214).
   - Name the port (`src/core/sanskrit/`, the four `tim` classes, the TContext re-mirror), the ratchet results, the
     five rows, and the survey result.
   - Footer `Refs: #214` (not `Closes`), then the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance
- Given the squash, then `git diff python-preprocessor-port/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`python-preprocessor-port/pre-squash`).
