# T13a: `PyOps` part 1

**Read** (pin): `PyOps.java` (1407) whole once, then port its arithmetic, comparison, truthiness, equality
(`eq` and the set/view equalities at :474-496), hashing and `typeName`/`isNative` parts. D2, D5.

## Steps
1. `PyOps.ts` + `PyOps-arith.ts`, `PyOps-compare.ts` (names indicative; split along the Java's own grouping).
2. Mixed int/float arithmetic exactly as the Java promotes; `__add__`/`__radd__` dispatch order and
   `NotImplemented` handling.
3. Replace every `unported: PyOps.*` placeholder T4-T12 left for these functions (grep for it).
4. Remove scripts that now pass from the ratchet list.

## Acceptance
- Given `1 + 2.5`, then a `PyFloat` 3.5; given `True + True`, then `2`.
- Given `[1, 2] == [1, 2.0]`, then `True`; given `{1, 2} == {2, 1}`, then `True`.
- Given a class with `__eq__` returning `NotImplemented` on both sides, then identity comparison as upstream.

Observability: N/A. Rollback: Reversible.
