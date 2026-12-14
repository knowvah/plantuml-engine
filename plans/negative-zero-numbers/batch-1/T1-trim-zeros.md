# T1: `trimZeros` turns `-0` into `0`

**Decision:** [D1](../decisions.md).

## Read first

- Upstream, at the pin:
  `git -C ~/git/knowvah/plantuml show b066ee08:src/main/java/net/sourceforge/plantuml/StringUtils.java | sed -n 505,645p`
- `git -C ~/git/knowvah/plantuml show b066ee08:src/test/java/net/sourceforge/plantuml/StringUtilsTest.java`:
  `test_formatDecimal` and `test_formatDecimal_roundsToZero`.
- `src/core/svg-format.ts:1-20` and `:75-130`; `src/core/java-number-format.ts:55-62`.

## Do

1. **Red.** In `tests/unit/core/svg-format.test.ts`:
   - upstream's rows that round to zero: `formatDecimal` of `-0.001` and `-0.0001` at 2, `0.004` and `-0.004` at 2,
     `0.0000004` at 6, `-0.4` at 0 and `1e-12` at 4 give `'0'`;
   - the rows beside them that must keep the sign: `-0.000123` at 6 gives `'-0.000123'`, `-0.5` at 0 gives `'-1'`,
     `-0.05` at 2 gives `'-0.05'`;
   - `trimZeros('-0')` and `trimZeros('-0.000')` give `'0'`; `trimZeros('-10')` gives `'-10'`;
   - `fmt(-0.0004)` gives `'0'`, and `formatPercent(-0.0000001, 3)` gives `'0%'`;
   - in a deferring scope, `formatDecimal(-1e-7, 3)` gives `'0'` (the exponent path).

   Run the file and see the new negative rows fail with `-0`.
2. **Green.** Port the end of upstream's `trimZeros`, keeping its order: trim when there is a dot, then test the result
   against `"-0"` in every case. Cite `StringUtils.java:627-645`.
3. Correct the comments that are no longer true in `svg-format.ts`:
   - `trimZeros`'s `@see` (`StringUtils.java#trimZeros`) and `formatDecimal`'s (`StringUtils.java#formatDecimal`,
     `:517-558`, called by `SvgGraphics#format`, `SvgGraphics.java:482-484`);
   - the header's `number-format.ts` paragraph: that file no longer exists.

   In `svg-graphics-core.ts`, the JSDoc of `format` says that a negative value rounding to zero prints `0`.
4. Run `npm run catalog`. Commit `docs/catalog.md` if it changed.
5. Run the formatter unit tests and `tests/unit/core/java-number-format.test.ts`. Read the counts.
6. Commit: `fix(svg): print 0, not -0, for a number that rounds to zero`, footer `Refs: #234`.

## Acceptance

- Given a negative value that rounds to zero, when `formatDecimal` prints it at any precision, then it is `0`.
- Given a negative value that does not, then its sign stays.
- Given `javaFormatF(-0.001, 2)`, then it is still `-0.00`.
- Given `colors Chocolate`, when rendered, then its first `points` holds the jar's
  `103.923,270,51.962,300,0,270,0,210,51.962,180,103.923,210`.

Observability: N/A, no new observable operations. Rollback: Reversible.
