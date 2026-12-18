# T3: re-measure and re-sign the three license rows

**Context.** T1 and T2 changed the page, and #290 asks for `cov-license`, `cov-licence` and `cov-license-upper` to be
re-measured and re-signed. Decisions: [D4](../decisions.md#d4-the-rows-are-re-measured-never-predicted-and-only-they-change),
[D5](../decisions.md#d5-re-signing-keeps-the-2026-11-12-acceptance-and-adds-290),
[D6](../decisions.md#d6-the-prose-follows-the-page).

**Write-set.** `plans/utility-factories-port/measurements/T3-cov/build-authored-baseline.mts` (`cov-license` reason),
`oracle/goldens/svg-utility/authored-baseline.json:335-367`, `oracle/accepted-divergences.json:303-329`,
`DIVERGENCES.md:1651-1669`.

**Read-set.** Those ranges; `.agent-notes/lec-T2.md`; `tests/oracle/svg-conformance/emitter.golden.test.ts:100-120`.

## Steps

1. **Reason.** In the builder's `cov-license` reason, item 7's clause also names the other core-theme authors
   (#290, ruling 2026-11-24).
2. **Measure.** Dry-run the builder with T2's full or short sha (never the word `HEAD`: it stamps the argument).
   Journal the three rows and `cov-refuse-license` (5 / 5 at planning). Run it with `--write`, then keep only the three
   license blocks: every other block must be byte-identical to HEAD. Check with `git diff`.
3. **Ledger (D5).** Edit the three entries as text. The measured clause reads `Measured <date> (lta T3,
   build-authored-baseline.mts at <sha>): <spelling>, <N> diffs, weightedScore <W> (was 163 / 197 before #290)`. Item
   1's clause says the year follows upstream's literal (#290); item 7's clause names the theme authors. Every other
   entry stays byte-identical.
4. **DIVERGENCES.md (D6).** Items 1 and 7, the "Open questions" paragraph removed, the "Rows" paragraph updated with
   the measured numbers and page size.
5. **Gates.** The authored ratchet and the ledger gates, then the batch close.
6. **Commit** `test(utility): re-sign the license rows for the theme credits`, footer `Refs: #290`.

## Acceptance

- Given T2's page, when the baseline is rewritten, then only the three license rows change, each with the measured
  numbers and T2's sha, and the ratchet is green.
- Given the ledger gates, then the three entries carry the #290 signature and every other entry is byte-identical to
  `<base>`.
- Given the license section of `DIVERGENCES.md`, then it has no open question, quotes the four added lines exactly,
  and holds the new numbers.
- Given `cov-refuse-license`, then its baseline row is unchanged.

Observability N/A — no new observable operations. Rollback Reversible (revert the commit).
