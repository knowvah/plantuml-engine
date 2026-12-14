# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T6 | Collapse the mission into one commit on the base | inline | branch history | T5 | [x] |

## T6

`<base>` is the mission base sha named in the execution prompt.

1. Tick this table, record each batch's close sha in the journal, and commit. Then `git tag stdlib-aws-v1/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit). Never
   `rebase -r`.
3. Verify that `git diff stdlib-aws-v1/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD` prints 1.
4. Write the message in Conventional Commits, lines ≤80: `feat(stdlib): ship the legacy aws v1 bundle in stdlib-aws`.
   - The body says why: #172's repro uses it, and the maintainer ruled to publish it (#226).
   - It states that `aws` v1 is MIT from milo-minderbinder/AWS-PlantUML, not CC BY-ND as #226 assumed, and that the icon
     artwork's own terms are unconfirmed.
   - It states the installed size, before and after.
   - The footer is `Refs: #226`. Not `Closes`: issues close when the branch merges. End with the harness's
     `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.
6. The final report leads with the licence fact and says that merging publishes it to npm.

## Acceptance
- Given the squash, then `git diff stdlib-aws-v1/pre-squash HEAD` is empty, and exactly one commit sits on `<base>`.

Observability: N/A. Rollback: Reversible (`stdlib-aws-v1/pre-squash`).
