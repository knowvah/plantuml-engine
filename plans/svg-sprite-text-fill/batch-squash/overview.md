# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T3 | Collapse the mission into one commit on the base | inline | branch history | T2 | [x] |

## T3

`<base>` is the mission base sha named in the execution prompt.

1. Tick this table, record each batch's close sha in the journal, and commit. Then
   `git tag svg-sprite-text-fill/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit).
   Never `rebase -r`.
3. Verify that `git diff svg-sprite-text-fill/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Message in Conventional Commits, lines ≤80: `fix(sprite): draw an unfilled svg sprite text black, as the jar does`.
   - The body says why: a Nano-parsed sprite `<text>` with no fill on itself, its groups or its style drew white,
     because `getColorOrWhite` got no colour; upstream `d65e76ebf` (`SvgNanoParser.java:310`) draws SVG's default,
     black. It names the six authored rows and the new gate.
   - The footer is `Refs: #239`. Not `Closes`: issues close when the branch merges. End with the harness's
     `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance

- Given the squash, then `git diff svg-sprite-text-fill/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`svg-sprite-text-fill/pre-squash`).
