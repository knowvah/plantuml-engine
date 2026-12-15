# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T4 | Collapse the mission into one commit on the base | inline | branch history | T3 | [x] |

## T4

`<base>` is the mission base sha named in the execution prompt.

1. Tick this table, record each batch's close sha in the journal, and commit. Then
   `git tag teoz-self-note-stack/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit).
   Never `rebase -r`.
3. Verify that `git diff teoz-self-note-stack/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Write the message in Conventional Commits, every line ≤80:
   `fix(sequence): stack two notes on one side of a self message outward`.
   - The body says why. Each note on a self message drew from the bare loop, so a second note on the same side sat on
     the first. Upstream `be41235dc` (#2939) has each `CommunicationTileSelfNote*` anchor on the tile it wraps
     (`TileBuilder.java:102-121`), and its drawn extent and box margin follow that tile too. It names the gate and its
     row count, and T2's outcome.
   - The footer is `Refs: #240`. Not `Closes`: issues close when the branch merges. End with the harness's
     `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance

- Given the squash, then `git diff teoz-self-note-stack/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`teoz-self-note-stack/pre-squash`).
