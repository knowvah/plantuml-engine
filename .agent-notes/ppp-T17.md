## Observation: JS `Math.*` and `java.lang.Math` differ in the last digit for the same input
- **Context**: porting `MathLib` (T17), comparing 5218 inputs (random, powers of ten, specials) through both, bit by bit (`/tmp` Java driver, JDK 21 microsoft-21, aarch64 macOS).
- **Finding**: `sin` 197, `cos` 182, `tan` 37, `log` 11, `exp` 4, `asin` 5, `atan` 5, `log1p` 5, `log10` 4, `cosh` 6, `sinh` 2, `tanh` 2, `acos` 1, `atan2` 1, `expm1` 1 mismatches (V8's fdlibm port, built with FMA contraction, against the JDK's). On this host `Math.X == StrictMath.X` for all of them except `sin` and `cos` (HotSpot intrinsics, 216 and 195 rows differ from StrictMath), so the jar's own `sin`/`cos` answer depends on the platform. `Math.hypot` is another algorithm in V8 (2046 of 5218 differ), so `FdLibm.ts` ports the JDK's. `MathLib.ulp.test.ts` pins 16 rows (`it.fails`) with the JDK value.
- **Impact**: no script of `tests/fixtures/python/scripts` reaches one; `math.exp(1)` is `2.718281828459045` here and `2.7182818284590455` on the jar. Porting `java.lang.FdLibm` (exp, log, pow, ...) would remove them but is outside what T17 asked (JS `Math.*`).
- **Confidence**: High (bit comparison over 5218 inputs)

## Observation: time and datetime scripts read the wall clock
- **Context**: `builtins/datetime_timestamp.py` and `time_gmtime_strftime.py` test `now().year > 2000` and `time.time()`.
- **Finding**: with D6's default clock (instant 0) they print False; upstream reads `System.currentTimeMillis()`. The ratchet runner now passes a fixed clock in 2026, as `Builtins.programs.test.ts` does for the Java-derived cases (`Run.java` takes the instant as its second argument).
- **Impact**: a new script that reads the clock needs the same clock in the ratchet runner.
- **Confidence**: High
