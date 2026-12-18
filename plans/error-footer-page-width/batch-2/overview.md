# Batch 2 — wire the three authored gates

Each task edits one gate file and depends only on T1. Run them inline, one at a time. Parallel agents do not pay for
themselves on three ~40-line edits (`rules/parallelism.md`).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T2 | `class-oneline-body` gate: import helper, move 3 rows | inline | `class-oneline-body.authored.test.ts` | T1 | [x] |
| T3 | `actor-line-routing` gate: import helper, move 2 rows, D4 rename | inline | `actor-line-routing.authored.test.ts` | T1 | [x] |
| T4 | `object-colour-refusal` gate: import helper, move 12 rows, D4 rename | inline | `object-colour-refusal.authored.test.ts` | T1 | [x] |

## Common steps (each task)

1. **Red.** First move the task's rows into `ERROR_PAGE` with the local exemption unchanged. Run the gate: each moved
   row fails with exactly `svg/@width` and `svg/@viewBox[2]` in `nonFooterDiffs`. Journal the failure.
2. **Green.** Import `FOOTER_FROM`, `footerPaths` (if still needed) and `errorPageFooter` from `./error-page-footer.js`.
   Delete the local `FOOTER_VERSION`, `FOOTER_FROM` and `footerPaths`. In `observeDN`, replace the `footer` and
   `onFooter` pair with `const onFooter = errorPageFooter(svg, jar);`. Keep `FROM_LINE` and `errorOf` local.
3. Remove the moved rows from `OPEN`, and remove any `OPEN_283`/`OPEN_LONG` constant left unused.
4. Update the file's header JSDoc: the footer now includes the page width when the version line is the widest block
   (#283 ruling, 2026-11-24, `error-page-footer.ts`). Update the `// 2026-11-24 …` row comments for the moved rows:
   keep the history and add `2026-12-17 efw: moved to ERROR_PAGE under the #283 ruling`.
5. Run the gate (read the count), then the other two gates. They must not change.

Batch close: full gates (README). Observability N/A. Rollback Reversible.
