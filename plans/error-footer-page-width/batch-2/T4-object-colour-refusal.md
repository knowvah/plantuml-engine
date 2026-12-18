# T4 — object-colour-refusal gate

**Write-set:** `tests/oracle/svg-conformance/object-colour-refusal.authored.test.ts`.
**Read-set:** that file (`:1-30`, `:60-72`, `:95-135`, `:136-260`, `:315-453`), `batch-2/overview.md` common steps,
T1's interface, [decisions.md D4](../decisions.md#d4-issue283-becomes-errorpagematches).

## Task

Follow the common steps. Move these 12 rows: `ocr-long`, `ocr-multiline`, `ocr-multiline-back`, `ocr-json-multi`,
`ocr-pf-package`, `ocr-pf-state-mixed`, `ocr-json-nested`, `ocr-state-json-nested`, `ocr-state-json`,
`ocr-desc-json`, `ocr-state-json-dup`, `ocr-desc-json-nested`. Delete `OPEN_283`, and `classError` only if it becomes
unused. Apply D4 as T3 does: rename the field and the test, and update the header bullet "A `#283` row … (at `ourLine`
while that differs)".

These three rows **stay OPEN** and become `errorPageMatches: true`, with the same `maxDiffs`, reason and `ourLine`:
`ocr-desc-json-comment` (28, #287), `ocr-state-json-comment` (28, #287), `ocr-desc-map-dup` (27, #286, `ourLine: 3`).

## Acceptance

- Given the wired gate, when it runs, then each of the 12 rows passes D5.
- Given `ocr-desc-map-dup`, when `observeD5` runs, then `nonFooterDiffs` still contains the `svg/@width` 383/384 diff
  (D3: ours' widest block is a listing line, not the version line).
- Given `ocr-desc-json-comment`, then `nonFooterDiffs` contains `svg/@height` 162/148 (D2), and not `svg/@width`.
- Given the OPEN table, then it holds exactly `ocr-ctl-state-json-nested`, `ocr-desc-json-comment`,
  `ocr-state-json-comment`, `ocr-desc-map-dup` and `ocr-ctl-transparent`, with unchanged `maxDiffs`.
- Given the file, then `grep -n "issue283\|OPEN_283\|function footerPaths"` finds nothing.

The second and third criteria are checks to run once and journal. They do not need to become permanent tests, unless
T1's unit test does not already cover the same shape.

Observability: N/A. Rollback: Reversible.
Commit: `test(object): count the version-line page width as footer (#283)` · `Refs: #283`.
