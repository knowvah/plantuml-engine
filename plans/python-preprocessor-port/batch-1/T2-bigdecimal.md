# T2: extend `BigDecimal`

**Read:** every `BigDecimal`/`MathContext`/`RoundingMode` use in `sanskrit` at the pin
(`git -C ~/git/knowvah/plantuml grep -n 'BigDecimal\|MathContext\|RoundingMode' b066ee08c -- src/main/java/sanskrit`):
`Fmt.java:25-40,76-83,98-100,125-126`, `MathLib.java` (`fsum`). Then the JDK semantics of each member used (JDK 21
`java/math/BigDecimal.java`: `BigDecimal(double)`, `round`, `setScale`, `unscaledValue`, `scale`,
`toPlainString`, `compareTo`). `src/core/decimal/README.md` lists what exists.

## Steps

1. List the members and rounding modes `sanskrit` uses (journal it). Port only those, each `@see` the JDK line.
2. `BigDecimal.fromDouble(d)`: the exact binary value (`new BigDecimal(0.1)` is
   `0.1000000000000000055511151231257827021181583404541015625`), from the IEEE-754 bits.
3. `round(MathContext)` and `setScale(n, RoundingMode)` for `HALF_EVEN`, `UP`, `DOWN` (and any other mode step 1
   finds), `unscaledValue()`, `scale()`.
4. Update `src/core/decimal/README.md`'s member table with the `sanskrit` call sites.

## Acceptance
- Given `fromDouble(0.1)`, then `toPlainString()` is the 55-digit exact value above.
- Given `fromDouble(2.675).round(new MathContext(3, 'HALF_EVEN'))`, then `toPlainString()` is `2.67`
  (the double is below 2.675).
- Given `fromDouble(1e22).setScale(2, 'HALF_EVEN')`, then `toPlainString()` is `10000000000000000000000.00`.
- Given the existing timing tests, then all still pass.

Observability: N/A. Rollback: Reversible.
