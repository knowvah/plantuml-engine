# T4: small value classes, types, exceptions

**Read** (pin, whole): `PyNone`, `PyNotImplemented`, `PySlice`, `PyTuple`, `PyList`, `PyRange`, `Cell`,
`PyInstance`, `PyFunction`, `BoundMethod`, `PyException`, `PyError`, `PySyntaxError`, `ExecutionLimitError`,
`Types`, `PyType`, `Builtin`, `PyModule` (about 700 lines together). D2 for `PyFloat`.

## Steps

1. `PyFloat` (port-only, D2): immutable, `readonly v: number`, no behaviour beyond construction; doc comment lists the
   Java `Double` it stands for.
2. Port each class. `PyError` is the thrown Python exception carrier: keep it an `Error` subclass with the Java
   fields, and its message as Java builds it. `Builtin.Fn` → a function type `(interp, args) => unknown`.
3. `PyModule.putPlain` converts plain Java values (maps, lists, strings) per `PyModule.java:59` onward: map that to
   the port's `PlainValue` (`src/diagrams/yaml/monomorph.ts:210`) as a structural type, without importing
   `src/diagrams/` here (copy the type shape or declare an interface; D8's allowlist covers `TContextPython.ts` only).
4. Tests: constructors and every method with logic (`PyType.lookup` MRO walk, `PyTuple` equality via T3,
   `PyRange` length and indexing, `PyError` message formatting).

## Acceptance
- Given `new PyTuple([1, new PyFloat(2.5)])` twice, then T3's structural equals says equal and hashes match.
- Given a `PyType` with a base, when `lookup` asks for a name only the base defines, then the base's value.
- Given `PyRange(0, 10, 3)`, then length 4 and items 0, 3, 6, 9.
- Given `Builtin.typeError('x')`, then a `PyError` whose type is `Types.TYPE_ERROR` and message `x`.

Observability: N/A. Rollback: Reversible.
