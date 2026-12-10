# T17: `math`, `json`, `time`, `datetime`

**Read** (pin, whole): `MathLib.java` (250), `JsonLib.java` (401), `TimeLib.java` (378), `DatetimeLib.java` (649).
D6. The port's `src/core/time/` (check whether its date arithmetic can serve `DatetimeLib`, but port what the Java
computes: it uses only `long` arithmetic and `currentTimeMillis`).

## Steps
1. Port the four modules and their registration on `Interp` (`addModule`).
2. `math.fsum` uses `BigDecimal` (`MathLib.java`). Transcendentals: JS `Math.*`; a last-ulp disagreement with a
   script's `.out` is journaled with the input, not rounded away.
3. `time.time()`/`datetime.now()` read the injected clock (D6). Tests pass an explicit clock.
4. Remove scripts that now pass from the ratchet list.

## Acceptance
- Given a clock at 86,400,000 ms, then `time.time()` is `86400.0` and `datetime.date.today()` is 1970-01-02 (naive UTC, `DatetimeLib.java:8`; per
  the Java's zone handling; quote it).
- Given `json.dumps({'a': [1, 2.5, None, True]})`, then `{"a": [1, 2.5, null, true]}`.
- Given `math.fsum([0.1] * 10)`, then `1.0`.

Observability: N/A. Rollback: Reversible.
