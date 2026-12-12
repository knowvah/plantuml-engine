# T19: complete `PythonLine` and `PythonChunks`

**Read** (pin, whole): `text/PythonLine.java` (210+; `unescapeBang` :59, `isStatementLine` :187, `endsWithColon`,
`afterBang`, `identifierEnd`), `tim/PythonChunks.java` (429; `textToPython` :234, `interpolationCode` :285,
`isNotEqualOperator` :336, `pythonString` :345, `closingBrace` :357, `code` :423), `PythonLineTest.java` (41).
The port: `src/core/text/PythonLine.ts`, `src/core/tim/PythonChunks.ts` (their PORT NOTEs).

## Steps
1. Port the missing members; bring every ported one to the pin (diff each against the Java).
2. `PythonChunks` emits text lines of a Python block as `_text(...)` calls (`textToPython`), `!{expr}` as
   `interpolationCode`: port byte for byte; these strings are compiled by T12's pipeline.
3. `PythonChunks.ts` may cross 500 lines: split into `PythonChunks-text.ts`.
4. Port `PythonLineTest.java` case for case.

## Acceptance
- Given `!!foo`, then `unescapeBang` gives `!foo` (the `class/delaja-41` sprite rows).
- Given each `PythonLineTest.java` case, then the same answer.
- Given a gutter block with a text line containing `!{x}`, then `code(chunk)` equals the Java's output for the same
  block (trace it by hand from `PythonChunks.java` and quote the lines).

Observability: N/A. Rollback: Reversible.
