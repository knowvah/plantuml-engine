# src/core/decimal -- the `java.math.BigDecimal` subset (timing-engine-port D3)

`src/core/math/` is `net.sourceforge.plantuml.math` (AsciiMath), hence `decimal/`.

Representation: a `bigint` unscaled value and an `int` scale (value = unscaled * 10^-scale), as in the JDK.
`compareTo` ignores scale; `toPlainString` and `toString` print it. Java `long` is a JS `number` (exact to 2^53).
Errors are `Error`s whose message is `Throwable#toString` (`java.lang.NumberFormatException: ...`), because
`ProtectedCommand` prints `t.toString()` (`command/ProtectedCommand.java:75`).

## Java member -> TS member (call site in `timingdiagram/`)

- `BigDecimal.ZERO` -> `ZERO` (`TimingRuler.java:83,86`, `CommandClock.java:149`)
- `BigDecimal.valueOf(long)` -> `valueOf(n)` (`TimingDiagram.java:377`); `new BigDecimal(long|int)` -> `valueOf` too
  (`TimingFormat.java:101`, `TimeTickBuilder.java:92`, `Panels.java:185`)
- `BigDecimal.valueOf(double)` -> `valueOfDouble(d)` (`TimeSeriesTest.java:14`)
- `new BigDecimal(String)` -> `new BigDecimal(s)` (`TimeTickBuilder.java:79,108`, `CommandClock.java:133,150`)
- `add`, `multiply`, `compareTo`, `signum` (`TimeTickBuilder.java:79`, `TimingDiagram.java:377`, `TimeTick.java`,
  `TimingRuler.java:82-86,277`)
- `doubleValue` (`TimingRuler.java`, `TimeSeries.java`), `longValue` (`TimingRuler.java:153,165,285,302`),
  `longValueExact` (`TimingFormat.java:63`)
- `toPlainString` (`TimingFormat.java:65`), `toString` (`layoutChars`)

Added for `sanskrit` (ppp T2; Java at b066ee08c). `BigDecimal-round.ts` holds `MathContext`, `RoundingMode`,
`divideAndRound` and the double decomposition (the 500-line limit):

- `new BigDecimal(double)` -> `fromDouble(d)`: exact binary value from the IEEE-754 bits (`Fmt.java:25,76,98,125`,
  `Builtins.java:275`, `MathLib.java:134`); `new BigDecimal(int)` -> `valueOf` (`Builtins.java:259`)
- `round(MathContext)` (`Fmt.java:30,33,98,125`); `new MathContext(p, mode)` -> `new MathContext(p, mode)`
- `setScale(n, RoundingMode)` (`Fmt.java:78`, `Builtins.java:259,275`)
- `unscaledValue()` (a `bigint`), `scale()` (`Fmt.java:39-40,77,99,126`); `BigDecimal.ZERO.add` and `doubleValue`
  (`MathLib.java:124,134,141`)
- Rounding modes: `HALF_EVEN`, `UP`, `DOWN` only (`Fmt.java:30,33`). `RoundingMode` is a string union.

Not ported (not reached): `abs`, `max`, `min`, `negate`, `divide`, `equals`, `hashCode`, `MathContext` constants and
the modes `CEILING`, `FLOOR`, `HALF_UP`, `HALF_DOWN`, `UNNECESSARY`.
