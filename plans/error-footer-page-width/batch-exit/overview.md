# Exit — docs, issue

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T5 | Record the ruling in the docs | inline | `docs/svg-conformance.md`, `DIVERGENCES.md` | T2, T3, T4 | [x] |
| T6 | Exit gates, issue comment, README summary | inline | `plans/error-footer-page-width/README.md`, journal | T5 | [x] |

## T5

- `docs/svg-conformance.md`, "Error pages" (`:135-200`): add a paragraph after "Oracle-only errors …" titled
  **The version line's width (#283, user ruling 2026-11-24).** It covers:
  - the mechanism (`PSystemError.java:124,128,134`);
  - that the authored error-row gates count `svg/@width` and `svg/@viewBox[2]` as footer when the version block is the
    widest block on both pages;
  - why height is not exempted (D2), and why "no Welcome block" alone is not the test (D3, `ocr-desc-map-dup`);
  - the helper, `tests/oracle/svg-conformance/error-page-footer.ts`.
- `DIVERGENCES.md`, "Error pages print this port's version, and the source name is `string`" (`:1602`): one sentence
  after the "No longer measured" paragraph, pointing to the new paragraph.
- Run `npm run docs:build` as well as the gates, since `docs/` changed.

Acceptance: given `docs/svg-conformance.md`, then "Error pages" names #283, 2026-11-24, both width paths and the helper
path.

## T6

1. Full gates (README) and `npm run catalog` (no drift). Check that `git diff <base> -- 'dist/*.d.ts' src/` is empty.
2. Re-run `footer-probe.mts`. Journal the counts: the 17 rows unchanged at 7 total diffs, and the gate buckets per
   file.
3. Tick the README "Done when" boxes and add a short mission summary (pre-squash commit list).
4. Comment on #283 with what landed and D2/D3. Say that D2 left height un-exempted and that widening it is one line in
   `WIDTH_PATHS`. Do not close it, and change no labels: it closes when the branch merges.

Observability N/A. Rollback Reversible.
