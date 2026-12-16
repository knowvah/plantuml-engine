# Decisions

## Auto-confirmed (unattended)

Planned unattended on 2026-12-16 from #282. Every decision below took the planner's recommendation; the rejected
options and the evidence are recorded for audit. None needs a ruling: the user ruled #282 on 2026-11-24 (option 2) and
#179 on 2026-11-12 fixed the line's text and its place in the list.

## D1. The line is #179's text, between KaTeX and pako

The #282 ruling: "add the #179 ruling's credit line, `ELK layout by @knowvah/elk-engine (EPL-2.0)
https://github.com/knowvah/elk-engine`". The #179 body lists the added credits in this order (lines 82-85 of
`gh issue view 179 --json body --jq .body`): KaTeX, ELK, pako, xmldom. The `license-page` brief's D1 sketch put ELK
there too (`plans/license-page/decisions.md:57-60`), and its D5 kept the added credits after Twemoji in the ruling's
order. So `CREDITS` becomes: ... Twemoji, KaTeX, **ELK**, pako, xmldom, blank.

Copy the characters from the issue, not from this file.

- **Rejected:** appending ELK after xmldom. It would reorder the ruling's own list for no reason.
- **Rejected:** wording it in upstream's credit form (`ELK (c) by ...`). The ruling fixes the text.

## D2. Nothing credits elkjs

The #282 ruling: "credit nothing for elkjs". No line in `License.ts`, `NOTICE` or `DIVERGENCES.md`'s license section
names elkjs today (`grep -n -i elkjs src/diagrams/version NOTICE` is empty at planning). T1 checks again; a hit in
any of them is removed in T1. `elkjs` shipping again is stop condition 7.

## D3. The rows are re-measured, never predicted

T2 runs `build-authored-baseline.mts` (dry run, then `--write`) and records what it measures for the three rows. The
`cov-license` reason in the builder replaces "the elk-engine line held back, #282" with the line's status under the
#282 ruling (for example "KaTeX, the elk-engine line (#282, ruling 2026-11-24), pako, xmldom in"). The other two rows
share it. `cov-refuse-license` must not move. Any other row moving is stop condition 1.

- **Rejected:** hand-editing the three rows' numbers in `authored-baseline.json`. Fitting; the builder is the source.

## D4. Re-signing keeps the 2026-11-12 acceptance and adds #282 to the signature

The divergence itself (the page describes plantuml-engine) was accepted by the #179 ruling. #282 settled a condition
inside it and asked for a re-sign. So each of the three `oracle/accepted-divergences.json` entries keeps `match`,
`scope` and `acceptedAt: "2026-11-12"`, and changes:

- `acceptedBy`: `user (ruling 2026-11-12, #179; ruling 2026-11-24, #282)`;
- `reason`: the new measurement (`Measured <date> (lec T2, build-authored-baseline.mts at <sha>)`, diffs and weighted
  score, `was 159 / 188 before #282`) and item 7 naming the ELK line in; the rest of the text unchanged.

Edit as text, not through a JSON round-trip, so other entries' escapes stay byte-identical. The only check on
`acceptedBy` is non-empty (`tests/oracle/svg-conformance/emitter.golden.test.ts:115`).

- **Rejected:** `acceptedAt: "2026-11-24"`. It would date the divergence's acceptance to the condition's ruling.
- **Rejected:** a new ledger entry per row. The `match.id`s are the same rows; two entries would double-sign them.

## D5. The prose follows the page

- `DIVERGENCES.md` license section: item 7's row lists the ELK line between KaTeX and pako; the "Open questions"
  paragraph drops its ELK sentence (the copyright-year and Themes questions stay); the "Rows" paragraph gets the
  measured page size, line count and row numbers.
- `License.ts` `CREDITS` JSDoc and `License.test.ts`'s `CREDITS` JSDoc: the line is in by the #282 ruling, after
  #265 made `@knowvah/elk-engine` the only ELK backend.
- Historical briefs (`plans/license-page/`) are not edited.

## Operational readiness (Phase 4, auto-confirmed)

- Observability: N/A, a pure render path with no new observable operation.
- Rollback: Reversible (revert the commit, or reset to the mission base `2b75e2996`, the squash commit's parent;
  the tag `license-elk-credit/pre-squash` only keeps the per-task history, and its parent already has the line).
- Scalability and on-call: N/A, a library string table.
- Backwards compatibility: no API, type or schema change; `dist/*.d.ts` unchanged (stop condition 5).
