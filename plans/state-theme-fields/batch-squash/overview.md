# Squash

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| T7 | One commit on the base | inline | branch history | T6 | [x] |

## T7

`<base>` is the mission base sha named in the execution prompt.

1. Journal each batch's close sha and commit, then `git tag state-theme-fields/pre-squash`.
2. Build one commit with `git commit-tree` from the final tree, with `<base>` as its only parent, and move the branch to it with
   `git reset --soft`. Never `rebase -r`.
3. Check that `git diff state-theme-fields/pre-squash HEAD` is empty and `git rev-list --count <base>..HEAD` prints 1.
4. Message: `refactor(theme): drop the state and description style fields`, lines of 80 or less.
   - Body, why: upstream has no such fields; each state reads its own merged style since #306, and the leftovers still coloured
     json leaves, history circles and transition-label links the jar leaves alone.
   - Footer: `BREAKING CHANGE:` naming the 19 fields and D4's `styleOverrides` replacements, since the release notes print it;
     then `Refs: #313` and `Refs: #222` (not `Closes`), then the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push.

## Acceptance
- Given the squash, then the diff against the tag is empty and exactly one commit sits on `<base>`.
- Given the message, then `BREAKING CHANGE:` starts a line in the footer, after a blank line.

Observability: N/A. Rollback: Reversible (`state-theme-fields/pre-squash`).
