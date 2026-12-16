The 2026-11-24 ruling is applied on `feature/parity-queue` (mission `license-elk-credit`, not pushed yet).

**The line.** The `license` page (and `licence`, `LICENSE`) now prints #179's line, byte for byte as #179 has it:

```
ELK layout by @knowvah/elk-engine (EPL-2.0) https://github.com/knowvah/elk-engine
```

It sits between the KaTeX and pako credits, the order #179's ruling lists them in (`src/diagrams/version/License.ts`, `CREDITS`, still citing `License.java:226-237`).

**Nothing credits elkjs.** `grep -rn -i elkjs src/diagrams/version NOTICE` prints nothing. `package.json` and `package-lock.json` hold no `elkjs` (`"@knowvah/elk-engine": "1.2.3"` only). Across `src/` and `DIVERGENCES.md`, `elkjs` comes up only as history: the ELK conformance note's "byte-identical to elkjs 0.12.2, the previous backend", and the license section's "nothing is credited for `elkjs`".

**Re-signed rows.** These are measured by `build-authored-baseline.mts` at `8625f298a`, not predicted:

| row | before (#179 page) | after |
|---|---|---|
| `cov-license` | 159 diffs, weighted 188 | 163 diffs, weighted 197 |
| `cov-licence` | 159 / 188 | 163 / 197 |
| `cov-license-upper` | 159 / 188 | 163 / 197 |

All three keep `acceptedAt: 2026-11-12`. They are now signed `user (ruling 2026-11-12, #179; ruling 2026-11-24, #282)` in `oracle/accepted-divergences.json`. `cov-refuse-license` did not move. The page is 64 lines and 581 × 779; it was 63 lines and 581 × 767. Its width is unchanged, because the ELK line is narrower than `addMit`'s widest line. In `DIVERGENCES.md`, "`license` page describes plantuml-engine" now names the line in item 7, drops the ELK open question and carries the new row numbers.

**Checks.** `npm test`, typecheck, lint, build and format all pass. The every-engine survey against `2b75e2996` shows 0 rows lost and 0 timeouts. `dist/*.d.ts` is unchanged.

**Commits.** The mission is squashed into one commit on `2b75e2996`, with the per-task history under the tag `license-elk-credit/pre-squash` (`b318f8b33` brief, `8625f298a` the line, `025440bbd` the rows). The commit says `Refs: #282`, so this issue stays open until the branch merges.

One side finding is in `.agent-notes/lec-T2.md`, and the mission did not act on it. The T3-cov baseline builder had drifted from `authored-baseline.json` since the 1b659af4e re-pin. 16 unrelated authored rows now measure below their pins, for example the `cov-refuse-*` rows at 7 → 5. Their pins are left as they were.
