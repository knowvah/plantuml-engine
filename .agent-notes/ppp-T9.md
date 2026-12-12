## Observation: the complexity hook does not see a file written through Bash
- **Context**: T7-T9 wrote source with shell heredocs; the hook (`~/.claude/hooks/check-complexity.py`) runs on Write/Edit only.
- **Finding**: nothing blocked a 533-line file or a CCN-17 function. Running `lizard -T nloc=30 -C 10 -a 5 -w <files>` (the hook's thresholds) found them; they were split before the commit. The same check over `src/core/sanskrit/` flags batch-2 code: `Memory.visit`, `Memory.visit_other`, `PyDict.normAt` (CCN 15), `PyInt.pow`, `PyInt.binary`, `PyOps.typeOfObject` (CCN 16), `PyType` constructor (6 parameters).
- **Impact**: the next edit of one of those files through Edit/Write is blocked by the hook until the function is split (D4).
- **Confidence**: High

## Observation: Character.digit accepts non-ASCII digits in a radix literal
- **Context**: `PyLexer.number` reads `0x`/`0o`/`0b` digits with `Character.digit(c, 16)` (PyLexer.java:264) and `Long.parseLong`.
- **Finding**: upstream lexes `0x٣` as 3, `0xＡ１` (fullwidth) as 161 and `0x१२` as 18; `0b٣` is "invalid or too large number literal". `PyLexer-chars.ts` ports the JDK digit definition (ASCII, fullwidth Latin, Unicode Nd by distance to the start of its run) and the lexer cases pin the values.
- **Impact**: do not replace `javaDigit` with `parseInt`; Python itself rejects these literals, so a fixture will never show the difference.
- **Confidence**: High (values from JDK 21 running the upstream lexer)

## Observation: the script parse oracle is a hash of the upstream dump
- **Context**: `PyParserTest.testScriptsMatchCPython` needs python3 and `tools/dump_ast.py`.
- **Finding**: `tests/fixtures/python/ast-sha256.json` holds the SHA-256 of upstream's `AstDump` of each of the 162 scripts (regenerate with `tests/fixtures/python/make-ast-fixtures.mjs`); the upstream test holds that dump equal to CPython's.
- **Impact**: a mismatch names the script but not the node; regenerate the dump with the script's harness to diff.
- **Confidence**: High
