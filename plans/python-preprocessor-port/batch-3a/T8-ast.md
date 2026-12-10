# T8: `Node`, `Ast`, `AstDump`

**Read** (pin, whole): `Node.java` (30), `Ast.java` (1208), `AstDump.java` (125).

## Steps
1. `Ast.java` holds the node classes. Port each as a TS class with the same name and fields (D1: nested Java classes
   become exported classes in `Ast.ts` and `Ast-*.ts` parts, grouped as the Java groups them, each under 500 lines).
   Keep constructors' validation and any helper methods.
2. `AstDump`: byte-identical dump format.
3. Tests: construct a few nodes by hand and assert their dumps; `AstDump` of every node kind at least once (coverage).

## Acceptance
- Given a hand-built `x = 1 + 2` tree, then `AstDump` prints the upstream format (derive it from `AstDump.java`, and
  confirm against a `PyParserTest.java` expectation once T9 lands).
- Given every node class, then each has a dump test (coverage ≥ 90% on these files).

Observability: N/A. Rollback: Reversible.
