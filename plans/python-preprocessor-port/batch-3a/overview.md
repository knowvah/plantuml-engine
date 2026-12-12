# Batch 3a: lexer and parser

Source text to `Code`. Each task ports one stage and the upstream test that drives it. `AstDump` gives a text form of
the tree, so parser tests compare dumps exactly as `PyParserTest.java` does.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T7 | `Token`, `PyLexer` | typescript-pro | `src/core/sanskrit/{Token,PyLexer}.ts`, tests | T6 | [x] |
| T8 | `Node`, `Ast`, `AstDump` | typescript-pro | `src/core/sanskrit/{Node,Ast,AstDump}.ts` (+ `Ast-*.ts` parts), tests | T7 | [x] |
| T9a | `PyParser`: driver, statements | typescript-pro | `src/core/sanskrit/PyParser*.ts`, `tests/unit/core/sanskrit/PyParser.test.ts` | T8 | [x] |
| T9b | `PyParser`: expressions, f-strings, escapes; port `PyParserTest.java` | typescript-pro | `src/core/sanskrit/PyParser*.ts`, `tests/unit/core/sanskrit/PyParser.test.ts` | T9a | [x] |

Interface outputs: `PyParser.parse(source, filename)` → the `Ast` module node; `Resolver` annotates scopes as the Java
does; `CodeGen.compile(...)` → `Code` (`Code.java`: instructions as `int[]` → `Int32Array` or `number[]`, constants,
names, line table, handlers). `Op` opcodes keep their Java numeric values (`Op.java`), because `Interp` dispatches on
`ins & 0xff`.
