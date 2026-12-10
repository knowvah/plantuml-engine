# T20: `PythonColorModule`, `PythonHint`, `PythonMacros`

**Read** (pin, whole): `tim/PythonColorModule.java` (122), `tim/PythonHint.java` (79), `tim/PythonMacros.java`
(273). Section 5 (macros) and 11 (errors) of `PYTHON_PREPROCESSOR.md`. The port's colour classes
(`src/core/klimt/color/`, `tim/builtin/color-utils.ts`): route through them, never re-implement a colour parse.

## Steps
1. Port the three. `PythonMacros.expand` scans text lines for declared macro calls (`splitArguments`, `unquote`,
   `closingParenthesis`): byte-for-byte parsing.
2. Tests: macro declare/expand/nesting/error cases from `vega/python/macro/*.puml` reduced to unit inputs; colour
   module functions against the legacy `%lighten`/`%darken` results; hint texts.

## Acceptance
- Given a declared macro `box(name)` and text `A -> box("x")`, then the expanded line upstream gives (from the
  matching `vega/python/macro` `.preproc`).
- Given `color.lighten("#336699", 20)` (or the Java's exact API), then the same hex as `%lighten("#336699", 20)`.
- Given an error on a line that looks like Python in a Python diagram, then `PythonHint.hint`'s exact text.

Observability: N/A. Rollback: Reversible.
