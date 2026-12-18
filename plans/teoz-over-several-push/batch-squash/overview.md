# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T4 | Collapse the mission into one commit on the base | inline | branch history | T3 | [x] |

## T4

`<base>` is the mission base sha named in the execution prompt.

1. Tick this table, record each batch's close sha in the journal, and commit. Then
   `git tag teoz-over-several-push/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit).
   Never `rebase -r`.
3. Verify that `git diff teoz-over-several-push/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Write the message in Conventional Commits, every line ≤80:
   `fix(sequence): push a teoz note over several clear of its & neighbour`.
   - The body says why. `noteTileFootprint` could not name a midpoint, so `PlayingSpace#ensureDisjoint`
     (`PlayingSpace.java:238-286`) registered nothing when a `&` pair held a note over several participants, and the
     diagram came out narrower than the jar's.
   - It then says how: a midpoint `Anchor` (`RealUtils.middle`), and `NoteTile#getMinX`/`getMaxX`
     (`NoteTile.java:315-332`) with the used width read before the solve. A `/` group's members give the
     `NotesTile` footprint (`NotesTile.java:228-246`).
   - It names the gate and its row count, and the follow-up issue T3 filed.
   - The footer is `Refs: #268`. Not `Closes`: issues close when the branch merges. End with the harness's
     `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance

- Given the squash, then `git diff teoz-over-several-push/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`teoz-over-several-push/pre-squash`).
