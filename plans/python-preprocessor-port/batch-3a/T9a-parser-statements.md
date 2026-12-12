# T9a: `PyParser`, driver and statements

**Read** (pin): `PyParser.java:1-620` (driver, token helpers `peek`…`expectNewline`, `statement` at :136,
`simpleStatements` at :196, `setContext` at :596). `PyParserTest.java` statement cases. `python/cases/parser_*.cases`.

## Steps
1. `PyParser.ts` holds the class and its fields; statement parsing goes to `PyParser-statements.ts`. `simpleStatements`
   (~400 lines) splits per D4 at its statement-kind branches, keeping their order.
2. Every `invalid`/`error` message byte for byte (`parser_invalid.cases`, `parser_unsupported.cases`).
3. Port the statement half of `PyParserTest.java`.

## Acceptance
- Given each statement kind in `PyParserTest.java`, then the same `AstDump` text.
- Given an unsupported statement from `parser_unsupported.cases`, then its exact message.
- Given `if x:\n    pass\nelse:\n    pass\n`, then the dump `PyParserTest.java` gives (or the one `AstDump` prints for
  upstream's tree, cross-checked by hand against the Java).

Observability: N/A. Rollback: Reversible.
