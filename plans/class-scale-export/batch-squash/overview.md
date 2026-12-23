# Squash

One commit for the branch.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T11 | Collapse the mission into one commit on the base | inline | branch history | T10 | [x] |

## T11

`<base>` is the mission base sha named in the execution prompt.

1. Record each batch's close sha in the journal, then run `git tag class-scale-export/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit). Never
   `rebase -r`.
3. Verify that `git diff class-scale-export/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Write the message in Conventional Commits, lines ≤80, for example `fix(class): scale once, through the core exporter`.
   - The body explains why: upstream scales the chrome-composed document at export, so scaling class geometry left the
     title, margins and ELK diagrams at 1x and crashed on SVG sprites.
   - Name the issues fixed, the files retired and the survey result.
   - The footer is `Refs: #344`, `Refs: #198`, `Refs: #406`. Not `Closes`: issues close when the branch merges.
   - End with the harness's `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance
- Given the squash, then `git diff class-scale-export/pre-squash HEAD` is empty, and exactly one commit sits on `<base>`.

Observability: N/A. Rollback: Reversible (`class-scale-export/pre-squash`).
