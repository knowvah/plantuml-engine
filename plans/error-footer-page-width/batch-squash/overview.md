# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T7 | Collapse the mission into one commit on the base | orchestrator | branch history | T6 | [x] |

`<base>` is the mission base sha named in the execution prompt (else T0's journaled sha).

1. Record each batch's close sha in the journal, then `git tag error-footer-page-width/pre-squash`.
2. Build one commit with `git commit-tree` from the final tree, with `<base>` as its only parent. Move the branch with
   `git reset --soft` or `git merge --ff-only`. Never `rebase -r`.
3. Verify that `git diff error-footer-page-width/pre-squash HEAD` is empty and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Message (Conventional Commits, lines ≤80), e.g.
   `test(oracle): count an error page's version-line width as footer`.
   - The body says why: `PSystemError.java:128-134` sizes the page by the widest block, and with no Welcome block that
     is the version line, which is this port's string by ruling. Name the helper, the 17 rows moved, D2 (width axis
     only) and D3 (widest on both pages, not "no Welcome").
   - The footer says `Refs: #283`, then the harness `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push.

Acceptance: given the squash, then the pre-squash diff is empty and exactly one commit sits on `<base>`.
Observability N/A. Rollback Reversible (`error-footer-page-width/pre-squash`).
