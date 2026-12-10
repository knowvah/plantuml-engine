## Observation: Methods and Builtins cannot build their Builtin objects at module load
- **Context**: porting `Methods.java` (static tables) and `Builtins.java` (static `FUNCTIONS`, `init()`, `EXCEPTION_INIT`, `OBJECT_INIT`).
- **Finding**: `Builtin -> PyOps -> PyOps-attr -> Methods/Builtins`, and `PyType`/`Types` are reached from `Builtin`. Any `new Builtin(...)` at the load of `Methods.ts`, `Builtins.ts`, or a module `PyType.ts` imports hits "Builtin is not a constructor" or a TDZ on `Types`. Mechanism used: `Methods` builds its five tables on the first `lookup` (the one cached, immutable value); `Builtins.install` runs `init()` per interpreter (stateless functions, shared type objects); the single `EXCEPTION_INIT`/`OBJECT_INIT` are made on first read and stored as the port-only `PyType.initMethod` of `BaseException`/`object`, which `PyType.lookup` reads (PyType cannot import `Builtins`); `BUILD_CLASS` stays in `Builtins-build-class.ts`; `Interp.isCallable` moved to `Interp-callable.ts` so `Builtins-functions.ts` need not import `Interp`.
- **Impact**: a new module that needs a `Builtin` constant must follow the same rule; module-load-order test catches it.
- **Confidence**: High

## Observation: the JS engine's Unicode data is newer than JDK 21's
- **Context**: `Methods-case.ts` maps Java's `Character.isLetter` etc. to `\p{...}` classes and `toUpperCase(Locale.ROOT)` to JS `toUpperCase`.
- **Finding**: over every code point, Node 26 (Unicode 17.0) differs from JDK 21.0.1 (15.0) in 9733 predicate results for characters assigned after 15.0 (Java: none of the flags) and in 2 for existing ones (U+0295 Ll->Lo, U+1171E), plus 55 upper/lower/title mappings, all of newly cased scripts (e.g. U+019B, U+A7CB). Titlecase has no JS primitive: `Character.toTitleCase` differs from the upper case only for the DZ/LJ/NJ/DZ digraphs and Georgian Mkhedruli (table measured on JDK 21).
- **Impact**: a str method on a character added to Unicode after 15.0 answers as Unicode 17 does. The jar's own answer moves with the JDK it runs on; not pinned here.
- **Confidence**: High (full differential run over 1,112,064 code points, /tmp only)

## Observation: Builtin.call wraps a String result as PyStr
- **Context**: testing `Methods.lookup(...).call(...)`.
- **Finding**: `Builtin.call` returns `PyStr` for a string result (Builtin.java:51-54); `.fn` returns the bare string.
- **Impact**: tests comparing a str result through `call` need `PyStr.text`.
- **Confidence**: High
