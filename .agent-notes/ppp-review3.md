## Observation: JDK BigDecimal checks a product's scale against `this`, not the product
- **Context**: Porting the scale-overflow behaviour of `BigDecimal#multiply` (review finding C11).
- **Finding**: JDK 21 `multiply` calls the instance `checkScale((long) scale + multiplicand.scale)`
  (BigDecimal.java:1575, :4683-4693), which saturates when THIS value is zero and throws otherwise:
  `1E-2147483647 * 0.0` throws `ArithmeticException: Underflow`, `0E-2147483647 * 0.1` gives scale
  2147483647. `doRound` uses `checkScaleNonZero` (:4789-4795), which names the error by the sign of the
  scale narrowed with `(int)`, so a scale just below `Integer.MIN_VALUE` is "Underflow".
- **Impact**: Any further BigDecimal operation ported must pick the matching JDK check; the names are
  not intuitive (scale too large = Underflow).
- **Confidence**: High (measured with JDK 21.0.1, pinned in tests/unit/core/decimal/BigDecimal.test.ts)

## Observation: ESLint flat-config negations need `dir/**/*`, not `dir/**`
- **Context**: Re-including plans/python-preprocessor-port/measurements in lint (finding F1).
- **Finding**: With `plans/**` in global ignores, `!plans/x/...` re-includes nothing; the ignore must be
  `plans/**/*` plus a negation for each directory level and the files (eslint.config.ts).
- **Impact**: Any later mission that wants its plans/ scripts linted adds negations the same way.
- **Confidence**: Medium (the `plans/**` failure is from the ESLint ignore docs, not tested here; the
  `plans/**/*` form is verified: the ppp scripts lint, other plans/ files report "File ignored")
