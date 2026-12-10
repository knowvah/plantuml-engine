## Observation: PyType cannot import Types at runtime
- **Context**: porting `PyType.lookup`, which tests `p == Types.OBJECT` (PyType.java:93), while `Types` builds its `PyType`s at module load.
- **Finding**: with a runtime import in both directions, evaluating `PyType.ts` first runs `Types.ts` before the `PyType` class exists (TDZ error). `Types.OBJECT` is the only builtin type with no parent, so `p.parent === undefined` is the same test; `types.test.ts` asserts that invariant.
- **Impact**: a later task adding a builtin root type, or porting `Builtins` (T15, which `lookup` reaches for `EXCEPTION_INIT`/`OBJECT_INIT`), must keep `PyType.ts` free of runtime imports of `Types`/`Builtins` (inject or import type-only).
- **Confidence**: High

## Observation: Java field and method of one name
- **Context**: `PyException` has a field `attrs` and a method `attrs()` (PyException.java:12,24).
- **Finding**: a TS class cannot have both; the method is `getAttrs()`, the field keeps `attrs`.
- **Impact**: transcribe `e.attrs()` as `e.getAttrs()`, `e.attrs` (null test) as `e.attrs`.
- **Confidence**: High
