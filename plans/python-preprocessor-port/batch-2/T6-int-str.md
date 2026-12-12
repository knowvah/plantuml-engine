# T6: `PyInt` and `PyStr`

**Read** (pin, whole): `PyInt` (171), `PyStr` (336). D2, D5. The pitfalls list in the task contract (floor
division, code points, `Character` predicates).

## Steps

1. `PyInt`: every operation, overflow test and conversion, as static functions; results are `number` (int) or
   `PyFloat` (true division, negative power). `fits`, `check`, `box`, `fromDouble` keep their names.
2. `PyStr`: the code-point-aware string (`ofCp`, `s`, the indexing helpers). Port its `Character.*` calls to the JDK
   definitions (a helper module if several classes need them; note it in the journal for T14).
3. Tests from `PyStrObjectTest.java`, `PyStrOpsTest.java`, `PyStrProducersTest.java` where they reach only these two
   classes (the rest wait for T18a; list which in the journal).

## Acceptance
- Given `PyInt.add(2147483647, 1)`, then `PyError` `OverflowError: integer overflow (this interpreter has 32-bit integers)`.
- Given `PyInt.mul(65536, 32768)`, then `OverflowError`; given `PyInt.mul(46340, 46340)`, then `2147395600`.
- Given `PyInt.floorDiv(-7, 2)`, then `-4`; `PyInt.mod(-7, 2)`, then `1`; `PyInt.floorDiv(1, 0)`, then upstream's `ZeroDivisionError` message (quote it from the Java).
- Given `PyInt.fromDouble(NaN)`, then `ValueError: cannot convert float NaN to integer`.

Observability: N/A. Rollback: Reversible.
