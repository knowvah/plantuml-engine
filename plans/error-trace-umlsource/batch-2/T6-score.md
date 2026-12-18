# T6: score a refusal by its trace size

## Context

[decisions.md D7](../decisions.md#d7-refusalscore-is-tracesize--10--score). First prove that no refusal reaches the merge
without an index: run `listing-probe` with a temporary assertion in `resolveAllRefused` (allow `NULL_SYSTEM`), then
remove it.

## Task

`refusalScore` uses `(traceIndex + 1) * 10 + commandScore` when the index is there, else `consumed`. Update the
`consumed` doc, and the comments that justify an engine's `consumed` scale by the tie-break.

## Write-set

`src/core/parse-refusal.ts`, its test, `tests/unit/dispatch/`, and
`tests/oracle/svg-conformance/activity-swimlane-keyword.authored.test.ts:119-121`.

## Acceptance

- Given two engines refusing the same line inside an include, then the first registered one owns the page
  (`PSystemErrorUtils.java`, `mergeV2`: strict `<`).
- Given `late` in `activity-swimlane-keyword`, then ours is the jar's message. Given `late-unknown`, then ours is the
  swimlane message and the jar's is `No such color`: update the pin, and read `CommandSwimlane2` for the check order. A
  fix of 1 to 3 lines may go in this commit; otherwise file it.
- `unwind2-S8/skin-class-after-reddress` still says `Cannot find style reddress`.
- `listing-probe`: at least 644 `same`, no row lost.

## Quality bar

As T1. Observability: N/A. Rollback: Reversible.

Commit: `fix(dispatch): score a refusal by its trace size` · `Refs: #287`.
