# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T10 | Collapse the mission into one commit on the base | orchestrator | branch history | T9 | [x] |

`<base>` is the mission base sha named in the execution prompt (else T0's journaled sha).

1. Record each batch's close sha in the journal, then `git tag error-trace-umlsource/pre-squash`.
2. Build one commit with `git commit-tree` from the final tree, with `<base>` as its only parent. Move the branch with
   `git reset --soft` or `git merge --ff-only`. Never `rebase -r`.
3. Verify that `git diff error-trace-umlsource/pre-squash HEAD` is empty and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Message (Conventional Commits, lines at most 80), e.g. `fix(error): list the trace the jar's parser read`.
   - The body says why: the page showed lines no parser saw, `render()` lost the `@start` line and the line number, and
     a document position cannot name a line inside an include or a repeated procedure. Name the trace index and the
     score change (D7), and the measured row counts.
   - The footer says `Refs: #287, #371`, then the harness `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push.

Acceptance: given the squash, then the pre-squash diff is empty and exactly one commit sits on `<base>`.
Observability N/A. Rollback Reversible (`error-trace-umlsource/pre-squash`).
