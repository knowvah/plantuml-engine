# T7: `Token`, `PyLexer`

**Read** (pin, whole): `Token.java` (67), `PyLexer.java` (334). Section 2 and 9 of `PYTHON_PREPROCESSOR.md`. Lexer
cases in `PyParserTest.java` and `python/errors/*.py` (tab rule: `Python syntax error: tabs are not allowed`, the
`sequence/fidoba-93` row).

## Steps
1. Port both. `KEYWORDS` (`PyLexer.java:15`) is a `HashSet` used for membership only: a TS `Set` (comment).
2. Keep every error message byte for byte; they reach error pages.
3. Tests: token streams for numbers (int, float, exponent, underscores if accepted), strings (quotes, prefixes,
   triple quotes, escapes left raw for the parser), indentation (INDENT/DEDENT), tabs, invalid characters (`$`:
   `invalid character '$'`, the zarelu/zoriso rows), line continuation.

## Acceptance
- Given `x = 1\n`, then tokens NAME `x`, OP `=`, NUMBER `1`, NEWLINE, ENDMARKER with upstream's line/column fields.
- Given a line indented with a tab, then the upstream tab error message, quoted from `PyLexer.java`.
- Given `$myjson.root`, then the upstream `invalid character '$'` error.
- Given nested indentation then dedent to 0, then one DEDENT per level.

Observability: N/A. Rollback: Reversible.
