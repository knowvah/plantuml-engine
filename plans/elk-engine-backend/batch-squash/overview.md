# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T6 | Collapse the mission into one commit on the base | inline | branch history | T5 | [x] |

## T6

`<base>` is the mission base sha named in the execution prompt.

1. Tick this table, record each batch's close sha in the journal, and commit. Then
   `git tag elk-engine-backend/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit).
   Never `rebase -r`.
3. Verify that `git diff elk-engine-backend/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Message in Conventional Commits, lines ≤80:
   `feat(elk): replace elkjs with @knowvah/elk-engine as the ELK backend`.
   - The body says why. Ruling 2026-11-24 on #265 made elk-engine the only ELK backend and removed elkjs. The new
     backend drives elk-engine's synchronous object model the way upstream's `elk/proxy/` layer drives ELK
     (`ElkNode.java`, `ElkWithProperty.java:29-46`), so the JSON seam and the private worker dispatcher that only
     elkjs forced are gone. It registers only `LayeredMetaDataProvider`, as the jar's service file does. Give T2's
     A/B result (N/93 byte-identical, re-pins if any). `loadElk()` keeps its signature and now works in a Web
     Worker.
   - The footer is `Refs: #265`. Not `Closes`: issues close when the branch merges. End with the harness's
     `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance

- Given the squash, then `git diff elk-engine-backend/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`elk-engine-backend/pre-squash`).
