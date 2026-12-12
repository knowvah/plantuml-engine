## Observation: Builtins.BUILD_CLASS cannot be a static field of Builtins.ts yet
- **Status**: Superseded (T15, `bde9c790f`): the cycle is broken by lazy build-once tables (`Methods` on first `lookup`, `PyType.initMethod`, `Interp-callable.ts`); `BUILD_CLASS` stays in `Builtins-build-class.ts`.
- **Context**: `CodeGen.classDef` loads `Builtins.BUILD_CLASS` as a constant (CodeGen.java:385); T15 ports `Builtins.java`.
- **Finding**: `Builtins.ts` is imported by `PySet`, which `Builtin` reaches through `PyOps`. A `new Builtin(...)` in a static initializer of `Builtins` runs before `Builtin` is defined when `Builtin.ts` is imported first (module-load-order test: "Builtin is not a constructor"). The stub object lives in `Builtins-build-class.ts` instead.
- **Impact**: T15 must break the cycle (for example `PySet` importing `count` from a leaf module) before moving the object, and every other `static final Builtin` of `Builtins.java` hits the same wall.
- **Confidence**: High

## Observation: upstream's disassembly is not a clean oracle for lone surrogates or tuple constants
- **Context**: `tests/fixtures/python/code-sha256.json` hashes `Code.disassemble()` of the 162 scripts, run on the upstream classes.
- **Finding**: a lone surrogate in a str constant prints as `?` through Java's stdout (str_surrogates.py), so the harness and the test both write it as a backslash, `u` and four hex digits first. A kwargs-names tuple constant prints as `sanskrit.PyTuple@<hashCode in hex>` (`Object.toString`), which is deterministic because `PyTuple.hashCode` is structural; `Code.describe` reproduces it.
- **Impact**: regenerate the manifest with `node tests/fixtures/python/make-code-fixtures.mjs`; do not hash raw stdout.
- **Confidence**: High
