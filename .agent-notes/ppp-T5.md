## Observation: Memory.live cannot tell equal Strings from one String
- **Context**: porting `Memory.visit`, which dedupes strs of 16+ chars through an `IdentityHashMap` (Memory.java:113).
- **Finding**: Java counts two distinct `String` objects of equal text twice and one object met twice once (measured on JDK 21: 244 vs 186 units for two globals). A JS string has no identity, so the port counts equal texts once.
- **Impact**: `live` can only be lower than Java's, and only for programs holding many equal long strings built apart, near the 160 MB limit. No library forces it other than the language; if it ever matters, counting every occurrence is the other (also inexact) choice.
- **Confidence**: High

## Observation: PyInt was needed before T6
- **Context**: `PyDict.norm` calls `PyInt.isWholeInt` (PyDict.java:52) and `PyRange.length` calls `PyInt.overflow`; T5's acceptance (1.0 and 1 are one key) needs them.
- **Finding**: `PyInt.ts` (whole class) and its tests landed in the T5 commit, together with the BIN_* part of `Op`, `PyOps.typeOf/typeName/isNative`, `Methods.need` and `Builtins.count` (each a partial file the owning later task extends).
- **Impact**: T6 is `PyStr` plus its upstream tests; T11a completes `Op`; T13/T14/T15 extend `PyOps`/`Methods`/`Builtins` in place.
- **Confidence**: High

## Observation: Interp surface typed as InterpHandle
- **Status**: Superseded (T12, `959807c9a`): `InterpHandle.ts` is removed; callers use `Interp`.
- **Context**: `Memory.live`, `PySet`'s methods and `Builtin.Fn` read `Interp.globals/modules/frames/handled/work/allocated/made`.
- **Finding**: `InterpHandle.ts` declares that surface as an interface; `tests/helpers/sanskrit-fake-interp.ts` implements it for tests.
- **Impact**: T12's `Interp` must satisfy it, then replace it.
- **Confidence**: High
