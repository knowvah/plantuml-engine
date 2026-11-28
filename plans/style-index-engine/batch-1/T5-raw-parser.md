# T5: `RawStyleParser`, `MergedStyleNode`

**Java:** `style/parser/RawStyleParser.java` (458, as of `96380842043`), `style/parser/MergedStyleNode.java` (322).
**Tests to port:** `style/parser/StyleParserTest.java` (50), `style/parser/MergedStyleNodeTest.java` (176),
`style/StyleLoaderParseStyleTextTest.java` (317; the parts that only need the parser now, the rest in T8).

**Writes:** `src/core/style/parser/{RawStyleParser,MergedStyleNode}.ts` plus `raw-style-parser-<part>.ts` helpers
(D3), tests.

Notes:
- Every error message is upstream's verbatim (`Unexpected character '{'` for `cov-err-style`), and every throw passes
  the 0-based line of the statement that starts the fault (`96380842043`'s `RawStyleParser` diff). Port the tolerated
  cases too (extra brace, unclosed block at EOF, unknown property, unknown selector: the `style_tolerated_*` fixtures).
- Variables (`--name: value` / `var(--name)`), `@media (dark)`, comments, quoted values and the `REMOVE_STARTING_QUOTE`
  handling: read where the Java does each, and compare with the old `parser/CssVariables.ts` and `Context.ts` before you
  decide a behaviour is new.
- Table test: every `.puml` in `~/git/knowvah/plantuml/src/test/resources/vega/nonreg/group2997/` whose name starts
  `style_error_` → its `<style>` body → the message and line upstream's parser throws (read each expected answer from
  the Java, then confirm with `scripts/oracle-render.sh` in T14). Journal the table.

## Acceptance
- Given `foo { { }`, when parsed, then `StyleParsingException` with message `Unexpected character '{'` and line 0.
- Given each `style_error_*` body, then the message and line equal upstream's.
- Given each `style_tolerated_*` body, then no exception and the same rule tree as the Java (asserted structurally).
- Given `MergedStyleNodeTest`'s cases, then the ported assertions pass.

Observability: N/A. Rollback: Reversible.
