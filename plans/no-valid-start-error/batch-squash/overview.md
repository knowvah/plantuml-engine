# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T4 | Collapse the mission into one commit on the base | inline | branch history | T3 | [x] |

## T4

`<base>` is the mission base sha named in the execution prompt.

1. Tick this table, record each batch's close sha in the journal, and commit. Then
   `git tag no-valid-start-error/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit).
   Never `rebase -r`.
3. Verify that `git diff no-valid-start-error/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Message in Conventional Commits, lines ≤80:
   `fix(error): draw the jar's no-valid-start image for an unclosed source`.
   - The body says why: a source with no closed `@start…@end` block drew the Welcome panel; the jar's string API
     (`SourceStringReader.java:174-177,265-277`) draws `@start<type> without @end<type>` (or `No valid @start/@end
     found, please check the version`) through `GraphicStrings.createForError`. Maintainer ruling on #263: mirror
     the string API, every diagram type, no divergence. The type is captured where upstream captures it
     (`BlockUmlBuilder.java:142-147`); 12 rows pinned against string-API oracles, upstream `T07.05` among them.
   - The footer is `Refs: #263`. Not `Closes`: issues close when the branch merges. End with the harness's
     `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance

- Given the squash, then `git diff no-valid-start-error/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`no-valid-start-error/pre-squash`).
