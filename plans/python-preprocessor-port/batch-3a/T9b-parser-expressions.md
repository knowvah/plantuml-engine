# T9b: `PyParser`, expressions, f-strings, escapes

**Read** (pin): `PyParser.java:620-1494` (`startsExpression` at :622, precedence climbing, `invalidOrUnsupported`
at :1052, `fstringParts` at :1239, `replacementField` at :1280, `newlines` at :1366, `unescape` at :1402,
`hexEscape` at :1479). Rest of `PyParserTest.java`.

## Steps
1. `PyParser-expressions.ts`, `PyParser-strings.ts` (f-strings, escapes), each under 500 lines.
2. Port the rest of `PyParserTest.java` (all 206 lines' cases).
3. Run `tests/fixtures/python/scripts/cases/*.cases` parse-only expectations if the format allows (journal if not).

## Acceptance
- Given every `PyParserTest.java` case, then identical dumps or messages.
- Given `f"{x!r:>{w}}"`, then the parts tree upstream builds.
- Given `"\x4"`, then upstream's escape error message.

Observability: N/A. Rollback: Reversible.
