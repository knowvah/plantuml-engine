# Exit

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| T17 | Re-measure everything, report on GitHub, write the summary | orchestrator | this brief, parity files | T16 | [x] |

## T17

1. If `src/` changed after batch 7's survey, rerun it with `verdict-diff.mjs <base>`: 0 lost in every engine.
2. Compare `/tmp/csq-svg-t1` (T1's capture) with the final tree in all five modes, and run `toward-jar.mts` on it: 0 away,
   and every difference is in the journal.
3. `npm run build`, then `cmp` each `dist/*.d.ts` with `/tmp/csq-base-dts/`.
4. Re-measure #220, #255, #258 and #261 from `tests/fixtures/class-style/`, with fresh oracles, against each done-when.
5. Search open issues before you file anything. Then comment once on each, with `gh issue comment <n> --body-file <file>`:
   - #308 and #222: the builder source, the query sites, the files retired, the theme reads before and after, the snapshot;
   - #220, #255, #258, #261: the diff counts, and the issue that holds any residual;
   - #313: the class theme fields that only a caller now sets;
   - #312: class is the third engine using the caller tier, with its entry points;
   - #304: which note fields and writer remain. #305: the ELK refusal behind `p_elk`.
   No comment may contain another brief's `plans/<x>/README.md` path. Do not close issues or change labels.
6. Write a "Mission summary" in the README: tasks and shas, gate counts, results, decisions to review, follow-ups. Tick
   the batches, run the gates and commit.

## Acceptance
- Given the final tree, then every "Done when" box in the README is ticked with its journal row, or its residual names an
  open issue.
- Given GitHub, then each issue in step 5 carries its result.

Observability: N/A. Rollback: Reversible (comments can be edited).
