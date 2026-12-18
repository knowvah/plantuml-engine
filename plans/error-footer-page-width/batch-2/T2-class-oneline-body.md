# T2 — class-oneline-body gate

**Write-set:** `tests/oracle/svg-conformance/class-oneline-body.authored.test.ts`.
**Read-set:** that file (`:54-60`, `:100-150`, `:200-334`), `batch-2/overview.md` common steps, T1's interface.

## Task

Follow the common steps. The rows to move are `ocb-long`, `ocb-mix-database-body` and `ocb-mix-database-empty`. The
ruling names `ocb-long` explicitly. Delete `OPEN_LONG` (`:118`) and `MIX_LINE_4` if it becomes unused. This gate has
no `issue283` field (D4 does not apply).

## Acceptance

- Given the wired gate, when it runs, then `ocb-long`, `ocb-mix-database-body` and `ocb-mix-database-empty` pass the D3
  error-page test (`observeD3(row)` equals `d3Expected(jarErrorOf(row))`).
- Given the OPEN table, then it holds exactly `ocb-desc-circle-alone`, `ocb-interface`, `ocb-entity`, `ocb-circle` and
  `ocb-unclosed`, with their current `maxDiffs`.
- Given the file, then `grep -n "function footerPaths\|#283 (needs-ruling)"` finds nothing.

Observability: N/A. Rollback: Reversible.
Commit: `test(class): count the version-line page width as footer (#283)` · `Refs: #283`.
