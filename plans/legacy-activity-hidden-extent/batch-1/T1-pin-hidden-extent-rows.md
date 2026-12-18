# T1: pin 8 legacy-activity hidden-extent rows

## Context

#276 is already fixed by #334: core `SvekResult`'s ink walk draws hidden nodes and lines whole. See the README
objective and [decisions.md](../decisions.md) D1 and D3. Six of these rows diverged on the pre-fix commit (README,
"Starting state"), and the other two are controls. This task pins them so that the fix cannot regress silently.

## Task

1. Re-render the oracles to prove the pin has not moved (stop 2):
   `scripts/oracle-render.sh /tmp/lahe-jar $PWD/plans/legacy-activity-hidden-extent/measurements/probes/*.puml`.
   Then diff each fresh `.svg` against the committed probe `.svg`, ignoring the `$version$` header line.
2. Copy the 8 `.puml` + `.svg` pairs from `plans/legacy-activity-hidden-extent/measurements/probes/` to
   `tests/fixtures/hidden-note-host/`, with names unchanged (`hnh-lap-*`).
3. In `tests/oracle/svg-conformance/hidden-note-host.authored.test.ts`, extend the `ZERO` entry after
   `'hnh-lap-hide-host'` (currently `:127-129`).
   - Keep the existing comment, then add one comment and the 8 names in sorted order.
   - Suggested comment: `// 2026-12-17 lahe T1 (#276): the same ink walk over every legacy-activity shape a hidden
     entity takes (a branch target, a -right-> target, a sync-bar branch, after a partition, the first entity, two
     tail entities), plus two controls whose hidden piece is interior (a middle node, a -[hidden]-> link).
     SvekResult.java:84,97, LimitFinder.java:79.`
4. Add one sentence to the file header (`:1-22`): the gate also holds hidden-entity document-extent rows for legacy
   activity (#276), whose rule is that `LimitFinder` measures what `UHidden` hides.
5. Run the gate (README, "Measurement commands"). It must collect 68 tests and pass.

There is no red step. The rows pin behaviour that is already correct, and the red evidence is the pre-fix
measurement in the README. Journal that rather than reverting `src/` to show red (D3).

## Write-set

- `tests/fixtures/hidden-note-host/hnh-lap-{hide-two,hide-branch,hide-right,hide-partition,hide-bar,hide-start,hide-mid,hidden-link}.{puml,svg}`
  (Create)
- `tests/oracle/svg-conformance/hidden-note-host.authored.test.ts` (Modify: `ZERO` list + header)

## Read-set

- `tests/oracle/svg-conformance/hidden-note-host.authored.test.ts:1-30,120-135,175-230`
- `src/core/svek/SvekResult.ts:195-225`, `src/core/svek/svek-result-edges.ts:85-112` (read only, to cite)
- `~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekResult.java:80-101`
- `~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/drawing/LimitFinder.java:73-83`

## Interface contracts

None. Nothing consumes this task's output except the gate.

## Acceptance

- Given the 8 pairs copied into `tests/fixtures/hidden-note-host/`, when the hnh gate runs, then it collects 68
  tests and every one passes.
- Given a freshly rendered jar `.svg` per probe, when it is compared with the committed one, then only the version
  header differs.
- Given the finished task, when `git diff <base> --stat -- src/` runs, then it prints nothing.

## Quality bar

- Every comment you add carries its upstream `file:line`.
- The README gates are green, and `npm run format:check` passes (prettier parses neither `.puml` nor
  `.svg`).
- Commit: `test(activity): pin hidden-entity extent across legacy activity shapes`, body says why (6 of 8 rows caught
  #276 on `deb720dba^`), footer `Refs: #276`.

Observability: N/A — no new observable operations. Rollback: Reversible (delete the rows).
