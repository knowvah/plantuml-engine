# Batch 4a: interpreter, operations, methods, builtins

`Code` to running programs. From T12 the scripts ratchet becomes the progress measure: each task removes the scripts
it makes pass from `scripts.ratchet.expected-failures.json`. T18a ports the Java harnesses; T18b empties the list.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T12 | `Interp` (opcode handler table, D4), limits, frames, handlers | typescript-pro | `src/core/sanskrit/Interp*.ts`, tests | T11b | [x] |
| T13a | `PyOps` part 1: arithmetic, comparison, truth, equality, hashing | typescript-pro | `src/core/sanskrit/PyOps*.ts`, tests | T12 | [x] |
| T13b | `PyOps` part 2: attributes, iteration, calls, `str`/`repr`, containers | typescript-pro | `src/core/sanskrit/PyOps*.ts`, tests | T13a | [x] |
| T14 | `Methods` (str, list, dict, tuple method tables) | typescript-pro | `src/core/sanskrit/Methods*.ts`, tests | T13b | [x] |
| T15 | `Builtins` | typescript-pro | `src/core/sanskrit/Builtins*.ts`, tests | T14 | [x] |

Interface outputs: `new Interp(out: (text: string) => void, clock?: Clock)` (D6), `run(source, filename)`,
`run(code)`, `compile`, `setGlobal`, `getModule`, `addModule`, `callFunction`, `setMaxSteps`, `setMaxDepth`,
`getSteps`, `setClock`, `getGlobalAsString`, `isCallable`, `functionName`, `isNone`, `str` (`Interp.java:50-212`).
`PythonRunner` (T21) uses exactly these.

**Upstream wins over CPython.** Acceptance values below are what CPython prints. Where upstream deviates on purpose
(`python/deviations/`, section 10 of `PYTHON_PREPROCESSOR.md`, `PySet.java:10-15` insertion order, 32-bit ints), the
Java is the spec: correct the expectation and cite the Java line.
