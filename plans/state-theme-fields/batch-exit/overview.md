# Exit

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| T6 | Measure everything, report on GitHub, write the summary | inline | this brief, catalog, parity files | T5 | [x] |

## T6

1. Check the README's "Done when" list line by line, with a journal row for each. `compare` first, then
   `field-equivalents.mts check`, then the d.ts diff.
2. `npm run svg:survey` in the background, then
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`: 0 lost in every engine. At a load above about
   20, set `SVG_PARITY_TIMEOUT_MS=240000 SVG_PARITY_CONCURRENCY=4`.
3. `npm run catalog` and `npm run parity:dashboard`. Commit what changed; if only `generatedAt` moved, restore it.
4. File the `needs-ruling` + `parity` issue (D7). Search open issues first. Scan `src` again for each field's readers and writers
   rather than copying #313's list. Give a table: field, who reads it, who writes it, the `styleOverrides` or `skinparam`
   replacement, or "none". Ask one question: delete all, or only those nothing reads? Include #312's list of fields with no
   config line.
5. Comment on #313 with `gh issue comment 313 --body-file <file>`: the 19 fields and their replacements (D4's table), the four
   renders that moved toward the jar, and the new issue's number. No comment may contain another brief's `plans/<x>/README.md`
   path. Close no issue and change no label.
6. Write a "Mission summary" in the README, run the gates and commit.

## Acceptance
- Given the final tree, then every "Done when" box but the squash is ticked with its journal row.
- Given GitHub, then the remaining fields are on one open `needs-ruling` issue that #313 links.

Observability: N/A. Rollback: Reversible.
