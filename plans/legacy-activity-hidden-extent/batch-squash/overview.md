# Squash

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T3 | Collapse the mission into one commit on `<base>` | orchestrator | git history only | T2 | [x] |

## T3

`<base>` is the mission base sha named in the execution prompt (`dff23c760` for this run). The
`legacy-activity-hidden-extent/pre-squash` tag is local-only: the mission never pushes, so the per-task commits it keeps
(the journal's `e25f8cfb6` among them) exist only in the checkout that ran the mission.

```sh
git status --porcelain   # must be empty
git tag legacy-activity-hidden-extent/pre-squash
git reset --soft <base>
git commit -F <msg-file>
git diff legacy-activity-hidden-extent/pre-squash HEAD   # must print nothing
git log --oneline <base>..HEAD   # exactly one commit
```

Message, wrapped at 80. This is the planning draft, written before the push-forward rows: the committed message adds
a paragraph on the 3 push-forward rows and a completion line, and carries the harness's actual attribution trailer.

```
test(activity): pin hidden-entity extent across legacy activity shapes

#276's mechanism was fixed by #334: core SvekResult's ink walk draws a
hidden node and line whole, as LimitFinder takes UHidden and still
measures (SvekResult.java:84,97, LimitFinder.java:79). Eight legacy
activity rows now hold it at 0 diffs against the jar; six of them
diverged before the fix.

Refs: #276

Co-Authored-By: <the harness attribution line>
```

The squash reruns no gate (the tree is identical, so the README's signing-rebase narrowing applies). Never push.

## Acceptance
- Given the squash, when `git diff legacy-activity-hidden-extent/pre-squash HEAD` runs, then it is empty.
- Given the squash, when `git log --oneline <base>..HEAD` runs, then it prints exactly one commit with `Refs: #276`.

Observability: N/A. Rollback: Reversible (`git reset --hard legacy-activity-hidden-extent/pre-squash`).
