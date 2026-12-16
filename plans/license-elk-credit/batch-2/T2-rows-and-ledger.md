# T2: re-measure and re-sign the three license rows

**Context.** #282's ruling: "Re-measure and re-sign `cov-license`, `cov-licence`, `cov-license-upper`." T1 changed the
page. Decisions: [D3](../decisions.md#d3-the-rows-are-re-measured-never-predicted),
[D4](../decisions.md#d4-re-signing-keeps-the-2026-11-12-acceptance-and-adds-282-to-the-signature),
[D5](../decisions.md#d5-the-prose-follows-the-page). Precedent: `plans/license-page/batch-2/T2a-authored-rows.md`,
`T2b-ledger-divergences.md`.

**Write-set.** `plans/utility-factories-port/measurements/T3-cov/build-authored-baseline.mts` (`cov-license` reason,
`:60-73`), `oracle/goldens/svg-utility/authored-baseline.json` (three rows, `:335-368`),
`oracle/accepted-divergences.json` (three entries, `:304-330`), `DIVERGENCES.md` (`:1646-1664`).

**Read-set.** Those ranges; `tests/oracle/svg-conformance/emitter.golden.test.ts:100-120`;
`tests/architecture/divergences-ledger.test.ts`.

## Steps

1. **Reason.** In the builder's `cov-license` reason, replace `the elk-engine line held back, #282` with the line's
   status (D3), for example `the elk-engine line in per #282's ruling 2026-11-24`. Keep the string under the
   complexity hook and lint limits.
2. **Measure.** Dry run `npx jiti plans/utility-factories-port/measurements/T3-cov/build-authored-baseline.mts HEAD`.
   Journal the three rows' `diffCount`/`weightedScore` and confirm no other row changes (stop condition 1). Then run
   it with `--write`, and check `git diff --stat oracle/goldens/svg-utility/authored-baseline.json`: only the three
   rows' `weightedScore`, `diffCount`, `reason`, `measuredAt`, `measuredAgainstCommit` may move.
3. **Ledger (D4).** Edit the three entries as text: `acceptedBy` to `user (ruling 2026-11-12, #179; ruling
   2026-11-24, #282)`; in `reason`, the measured clause becomes `Measured <date> (lec T2, build-authored-baseline.mts
   at <sha>): <spelling>, <N> diffs, weightedScore <W> (was 159 / 188 before #282)` and item 7's clause names the ELK
   line in. Leave `match`, `scope`, `acceptedAt` and every other entry byte-identical (`git diff` shows 6 changed
   lines at most).
4. **DIVERGENCES.md (D5).** Item 7's row: add the ELK line between KaTeX and pako, quoted exactly, citing the #282
   ruling. "Open questions": drop the ELK sentence; keep the copyright-year and Themes questions. "Rows": the page is
   `581 × 779 (64 lines, no image)` (or what T1 derived), the new diffs / weighted score.
5. **Gates.** Authored ratchet and the ledger gates (README "Measurement commands"): green. Then the batch close.
6. **Commit** `test(utility): re-sign the license rows for the elk-engine credit`, footer `Refs: #282`.

## Acceptance

- Given T1's page, when the builder runs with `--write`, then only the three license rows change, each with the
  measured numbers and `measuredAgainstCommit` = T1's commit (or HEAD at measurement), and the ratchet is green.
- Given the ledger, when the ledger gates run, then the three entries carry the #282 signature and the new
  measurement, and every other entry is byte-identical to `<base>`.
- Given `DIVERGENCES.md`, when grepped for `held back` or `is not printed yet` in the license section, then nothing
  matches, and the section names the ELK line and the new row numbers.
- Given `cov-refuse-license`, then its numbers are unchanged.

Observability N/A — no new observable operations. Rollback Reversible (revert the commit).
