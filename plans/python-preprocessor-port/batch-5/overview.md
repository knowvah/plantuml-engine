# Batch 5: preprocessor integration

The interpreter meets the preprocessor. After this batch a diagram's Python lines run as the jar runs them. The vega
ratchet becomes the measure; the survey and verdict-diff run at every task that changes `src/core/tim/` behaviour
(at least at batch close).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T19 | Complete `PythonLine` and `PythonChunks`; port `PythonLineTest.java` | typescript-pro | `src/core/text/PythonLine.ts`, `src/core/tim/PythonChunks*.ts`, tests | T18b | [x] |
| T20 | `PythonColorModule`, `PythonHint`, `PythonMacros` | typescript-pro | `src/core/tim/{PythonColorModule,PythonHint,PythonMacros}.ts`, tests | T19 | [x] |
| T21 | `PythonRunner` | typescript-pro | `src/core/tim/PythonRunner*.ts`, tests | T20 | [x] |
| T22 | Re-mirror `TContext` execution: chunks replace the body (D7) | orchestrator | `src/core/tim/{TContext,TContextPython,EaterAffectation,TLineType}.ts`, `src/core/tim/iterator/CodeIteratorAffectation.ts`, `tests/unit/core/tim/AffectationWithoutDollar.test.ts`, tests | T21 | [x] |
| T23 | `TContext` data and the side changes of `0537b558644` (YAML header, args, theme, resources, reserved names, iterators, builtins) | orchestrator | `src/core/tim/**`, `src/core/BlockUmlBuilder.ts`, `src/core/tim/StringLocated.ts`, `tests/architecture/layering.test.ts`, tests | T22 | [x] |

Interface: `PythonRunner` keeps upstream's package-private API as exported methods: `run(code, lines): string[]`,
`interpolate(text, lenient): string`, `expandMacros(text, at): string`, `isMacro(name)`, `hasMacros()`, and
`EaterExceptionMessage { message; at?: StringLocated }` (`PythonRunner.java:252-372`). Its constructor takes what
`TContext.java:414-428` passes: version, arguments, metadata, diagram strings (`filename`, `dirpath`, `filedate`,
`xargs`), a theme supplier, a resource reader, a warning sink, legacy names; plus the clock and random (D6).
