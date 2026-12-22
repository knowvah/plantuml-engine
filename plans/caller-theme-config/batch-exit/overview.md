# Exit

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| T11 | Re-measure everything, report on GitHub, write the summary | orchestrator | this brief, parity files | T10 | [x] |

## T11

1. If `src/` changed after batch 2's survey, rerun it with `verdict-diff.mjs <base>`: 0 lost in every engine.
2. `compare` against `/tmp/ctc-base`, and the five `equal` runs. Every difference is explained in the journal.
3. `npm run build`, then `cmp` each `dist/*.d.ts` with `/tmp/ctc-base-dts/`.
4. Render the fixture oracles again and check that they equal the committed files.
5. Search open issues before you file anything. Then comment once on each, with `gh issue comment <n> --body-file <file>`:
   - #312: the mechanism, D3's pairing of names, what changed for a caller, and **the unmapped list with each field's reach,
     as the question the issue asked for**;
   - #313: the fields that no longer have any reader, which its option 2 can now delete;
   - #222: the caller tier is gone from the three engines.
   No comment may contain another brief's `plans/<x>/README.md` path. Do not close issues or change labels.
6. Write a "Mission summary" in the README: tasks and shas, gate counts, results, decisions to review, follow-ups. Tick
   the batches, run the gates and commit.

## Acceptance
- Given the final tree, then every "Done when" box in the README is ticked with its journal row.
- Given GitHub, then each issue in step 5 carries its result.

Observability: N/A. Rollback: Reversible (comments can be edited).
