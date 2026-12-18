# T3 — actor-line-routing gate

**Write-set:** `tests/oracle/svg-conformance/actor-line-routing.authored.test.ts`.
**Read-set:** that file (`:1-30`, `:60-70`, `:140-210`, `:270-407`), `batch-2/overview.md` common steps, T1's
interface, [decisions.md D4](../decisions.md#d4-issue283-becomes-errorpagematches).

## Task

Follow the common steps. The rows to move are `alr-pf-box` and `alr-seq-only`. Delete `OPEN_283`. Apply D4:

- rename `issue283?: true` to `errorPageMatches?: true`, and update its doc;
- rename the destructured `issue283` in the open-rows loop;
- rename the manifest test to `every OPEN row names its issue, and every no-Welcome OPEN row asserts items 1 to 4`,
  with the same logic on the renamed field. After the move no OPEN row has `jar.welcome === false`, so the check holds
  vacuously. It stays as the guard for the next such row.
- Update the header bullet that mentions "A `#283` row".

## Acceptance

- Given the wired gate, when it runs, then `alr-pf-box` and `alr-seq-only` pass D7.
- Given the OPEN table, then it holds exactly `alr-dashed`, `alr-order` and `alr-unknown-bare`, with their current
  `maxDiffs`.
- Given the file, then `grep -n "issue283\|OPEN_283\|function footerPaths"` finds nothing.

Observability: N/A. Rollback: Reversible.
Commit: `test(sequence): count the version-line page width as footer (#283)` · `Refs: #283`.
