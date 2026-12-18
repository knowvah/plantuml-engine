# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T14 | Re-measure, check the d.ts, file the step issues, comment on #300 and #381 | orchestrator | `docs/parity-report.md`, `parity-*.json`, this brief | T13 | [x] |

## T14

1. If a `src/` change landed after batch 4's survey, rerun `npm run svg:survey` and
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`: 0 lost in every engine. Otherwise
   batch 4's close stands; journal that.
2. `npm run parity:dashboard`. If `docs/parity-report.md` differs only in timestamps, leave it at HEAD.
3. `npm run build`, then compare `dist/*.d.ts` with `/tmp/clst-base-dts/`: no change (stop condition 5).
4. Re-measure #291 with the issue's repro and `scripts/oracle-render.sh`.
5. **File the step issues (D1)**, description first. Search open issues for a twin first. Each is labelled `parity` and
   `queue:held`, its body starts "Re-mirror umbrella #300, step N of 3" and ends "Blocked by #300.":
   - step 2, **description**: move description onto `PSystemCommandFactory`, `CommonCommands` and the shared commands;
     port `descdiagram/command/*` and `CommandPackageWithUSymbol`; members #284, #215, #286, #251; also
     ``usecase U as "a` `` / `` b" #badcol`` refused one line late (comment on #300).
   - step 3, **class**: the same with `classdiagram/command/*`; members #285, #295, #257, #205, #296, #331; also
     `object o` followed by a standalone `{` must say `Object already exists: o`, and `json J {` with an unclosed body must
     be refused at the opener, and an empty `note on link` / `end note` must say `No note defined`.
   Each body gives the fork count for its engine from T13's pin, names this brief as the worked example, and carries
   #300's done-when for its engine. Comment `Step: #<step issue>.` on each member.
6. File one `queue:held` + `parity` issue, "Blocked by #300.", for the other engines' dispatch-loop and
   `common-commands-1` copies (timing, wire, regex, ebnf, cheneer, activity-legacy, nwdiag, board, listsprite), naming
   `PSystemCommandFactory.java` and `CommonCommands.java` and the files. Follow the driver's rule for a new issue
   numbered above #136.
7. **Comment on #381**: core `ProtectedCommand` exists (path), state uses it, the seven copies remain.
   **Comment on #300** with `gh issue comment 300 --body-file <file>`: the classes ported, what state retired, the
   snapshot and survey results, #291's outcome, the probe rows that now match, the note-colour half of the 2026-12-18
   comment that is done for state, the issues filed, and that steps 2 and 3 remain.
8. Write the README "Mission summary": tasks, pre-squash shas, gate counts, decisions flagged for review, follow-ups.
   Tick the batches, run the README gates, and commit.

A comment must not contain private information or a path outside this repository.

## Acceptance
- Given the final tree, then every engine shows 0 lost against `<base>`, and `dist/*.d.ts` is unchanged.
- Given GitHub, then the two step issues exist in order, each member names its step, and #300 and #381 carry their
  comments.

Observability: N/A — no new observable operations. Rollback: Reversible (issues can be closed; comments edited).
