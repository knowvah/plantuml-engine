# Batch 2: object model

The runtime values and containers every later class touches. These classes reference each other and `PyOps`
cyclically in Java; in TS, keep imports type-only where a cycle would run at module load, and fill a not-yet-ported
`PyOps` call with a thrown `Error('unported: PyOps.<name> (T13)')` that a later task replaces (journal each).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T4 | Small value classes and the type/exception model | typescript-pro | `src/core/sanskrit/{PyNone,PyNotImplemented,PyFloat,PySlice,PyTuple,PyList,PyRange,Cell,PyInstance,PyFunction,BoundMethod,PyException,PyError,PySyntaxError,ExecutionLimitError,Types,PyType,Builtin,PyModule}.ts`, `tests/unit/core/sanskrit/*` | T3 | [x] |
| T5 | Containers: `PyDict`, `PySet`, `PyHashKey`, `PyView`, `PyIter`, `Memory` | typescript-pro | `src/core/sanskrit/{PyDict,PySet,PyHashKey,PyView,PyIter,Memory}.ts`, tests | T4 | [x] |
| T6 | `PyInt` and `PyStr` | typescript-pro | `src/core/sanskrit/{PyInt,PyStr}.ts`, tests | T4 | [x] |

Interface outputs: the classes keep upstream's field and method names (`PyList.items`, `PyDict.map`,
`PyDict.Entry`, `PyType.lookup`, `PyModule.putString/putStringMap/putPlain/put`, `Builtin.typeError`,
`Builtin.none`, ...), so later tasks transcribe Java call sites one for one.
