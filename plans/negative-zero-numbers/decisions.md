# Decisions

**D1. The rule goes in `trimZeros`, where upstream has it.**

- _Context:_ upstream returns `"0"` in two places: `trimZeros` (`StringUtils.java:639-642`) and the int fast path
  (`buildFixedDecimal`, `:593-594`). The fast path is a JVM and TeaVM speed-up with the same output as
  `trimZeros(String.format(…))`, which upstream's own tests assert (`StringUtilsTest.java`,
  `test_formatDecimal_matchesReference`). Ours has only the second form: `trimZeros(javaFixedN(x, decimals))`.
- _Decision:_ port the last three lines of `trimZeros`. As in the Java, the test runs on the result whether or not the
  string had a dot, so `"-0"` at 0 decimals becomes `"0"` too. Do not port the fast path.
- _Consequences:_ `formatDecimal`, `fmt`, `formatPercent`, `formatOpacity` and every emitter get it at once.
  `javaFixedN` is unchanged, so `javaFormatF` still prints `-0.00` for `String.format("%.2f", -0.001)`, as Java does.
  That is chart label text, and `tests/unit/core/java-number-format.test.ts` pins it.

**D2. The gate rides the refusal sweep.**

- _Context:_ `refusal-coverage-gate.ts` already renders every source in `test-results/dot-cache` and `oracle/goldens/svg-*`, in
  four parts, in CI. The
  colour-validity check (ucol D3) is a second question asked of the same renders.
- _Decision:_ ask a third one there. No new sweep.
- _Consequences:_ the gate costs one regular expression per render. It covers both trees and every engine, including
  rows that no ratchet pins. A new fixture is covered when it is pinned, which the completeness check forces.

**D3. The check looks at numeric attributes, and has no exceptions.**

- The attributes are those in which the jar prints a number that can be negative or zero: `x`, `y`, `x1`, `y1`, `x2`,
  `y2`, `cx`, `cy`, `r`, `rx`, `ry`, `dx`, `dy`, `width`, `height`, `points`, `d`, `viewBox`, `transform`, `textLength`,
  `offset`. The list comes from an inventory of every attribute in the cached and golden jar SVGs, plus
  `r`, which no jar SVG there has.
- Text content is out. A label may say `-0`, and Java's `%.2f` prints `-0.00`.
- `id`, `href`, `title` and `data-*` are out: they hold user text. `style` is out: its numbers are widths and dash
  lengths, and it may hold a `url(#…)`.
- A token is `-0`, alone or with a zero fraction (`-0.`, `-0.000`), not part of a longer number. `M-0,5` counts, and
  `-0.5` and `10-0` do not.
- The jar has no such token in 17,663 SVGs, so the check reads no golden and has no allowlist.

**D4. Two proofs: identical renders, then the survey.** The sweep compares every render byte for byte with the base's, so
it sees what the survey's comparator cannot. The survey answers the issue's own question. Both write to `/tmp`: the
committed `parity-*.json` files would change only in `generatedAt`.

## Operational readiness

- **Observability:** N/A. No operation is added.
- **Rollback:** Reversible. Revert the squash commit.
- **Scale, on-call:** N/A. One string comparison per number.
- **Backwards compatibility:** no API, option or schema change.

## Auto-confirmed (unattended)

Nobody was present on 2026-12-13, so these were taken as recommended. Each is open to review.

| Decision | Rejected | Evidence |
|---|---|---|
| D1 in `trimZeros` | In `javaFixedN`: breaks Java's `-0.00` in `%f` text, which a unit test pins. In `formatDecimal` only: `formatPercent` and `formatOpacity` call `trimZeros` directly. Porting the int fast path: no output difference | `StringUtils.java:517-645` at the pin; `svg-format.ts:117-230`; `java-number-format.ts:55-62` |
| D2 on the refusal sweep | A new sweep: doubles the most expensive CI test. A stricter `compareSvg`: changes the verdict function of every ratchet and the survey, and covers pinned rows only | `refusal-coverage-gate.ts`; `colour-validity-check.ts` |
| D3 numeric attributes, no allowlist | Scan the whole document: user text and Java `%f` labels can say `-0`. Subtract the golden's own tokens: there are none. Compare every number token with the jar's as text: a wider question than the issue asks | The jar inventory and the zero count in the README |
| D4 sweep and survey, to `/tmp` | Survey only: it cannot see this change. Committing the reports: only timestamps move | `svg-parity-survey.ts` writes `generatedAt` |
| Serial, inline tasks | Subagents | Two small tasks; T2 needs T1 |
