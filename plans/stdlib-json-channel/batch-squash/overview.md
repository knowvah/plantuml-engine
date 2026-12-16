# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T6 | Collapse the mission into one commit on the base | inline | branch history | T5 | [x] |

## T6

`<base>` is the mission base sha named in the execution prompt.

1. Tick this table, record each batch's close sha in the journal, and commit. Then
   `git tag stdlib-json-channel/pre-squash`.
2. Build one commit from the final tree with `<base>` as its only parent (`git reset --soft <base>`, then commit).
   Never `rebase -r`.
3. Verify that `git diff stdlib-json-channel/pre-squash HEAD` is empty, and that `git rev-list --count <base>..HEAD`
   prints 1.
4. Message in Conventional Commits, lines ≤80: `fix(stdlib): load %load_json('<bundle/x.json>') from the json channel`.
   - The body says why: the jar reads each bundle's JSON channel (`Stdlib.java:117-138`, filled by
     `SpmBuilder.java:102-110`); the port had none, so `office`, `awslib14`, `material7.4.47` and `azure` `all.puml`
     included nothing (22 upstream rows). Name the lookup's crash row (D2), the prefetch discovery (D4) and the
     package field (D5).
   - The footer is `Refs: #249`. Not `Closes`: issues close when the branch merges. End with the harness's
     `Co-Authored-By` trailer.
5. Leave the commit unsigned, and do not push. Keep `commit.gpgsign` as it is.

## Acceptance

- Given the squash, then `git diff stdlib-json-channel/pre-squash HEAD` is empty, and exactly one commit sits on
  `<base>`.

Observability: N/A. Rollback: Reversible (`stdlib-json-channel/pre-squash`).
