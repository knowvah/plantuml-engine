# Exit: docs, issues

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T8 | Docs | inline | `docs/svg-conformance.md`, `docs/catalog.md`, `DIVERGENCES.md` if it describes the listing | T7 | [x] |
| T9 | Exit gates, issues, README summary | inline | `plans/error-trace-umlsource/`, journal | T8 | [x] |

## T8

- `docs/svg-conformance.md`, "Error pages": the height sentence cites "#287's listed comment line" as a live defect; put
  it in the past tense. Add the new gate to the list of authored error-row gates ("three" becomes "four"), and say it
  checks `render` as well as `renderSync`.
- `npm run catalog`, and `npm run docs:build`.

## T9

1. Full gates (README). `git diff <base> -- 'dist/*.d.ts'` after a build at both revisions is empty.
2. Run both probes. Journal the counts and any row whose verdict changed for the worse (expect none).
3. Comment on #287 and #371 with what landed. Do not close them or change labels: they close when the branch merges.
4. Search first, then file per the execution prompt's filing rules, only if no open issue covers it:
   `PSystemErrorUtils#checkBasicError` is unported (the `@startuml` DOT, ditaa, salt and nwdiag hints; about 22 corpus
   rows print `Syntax Error?`). Say that these rows are already conformant by the 2026-10-10 ruling, so it is
   message-only work. An issue numbered above #136 needs its "Blocked by" line on #136 if it is `queue:ready`.
5. Comment on #372 that a block's located source is now on `BlockUmlOk`, which its crash page needs.
6. Tick "Done when" and add a short mission summary with the pre-squash commits.

Acceptance: given `docs/svg-conformance.md`, then it names four gates and no longer calls #287 open.
Observability N/A. Rollback Reversible.
