# T3: `StyleQueries`

**Java:** `style/StyleQueries.java` (380 lines, 170 `public static final StyleQuery` / factory members,
`8a92b93099e`).

**Writes:** `src/core/style/StyleQueries.ts` (and, if the 500-line cap bites, `style-queries-<group>.ts` parts
re-exported from it, D3), `tests/unit/core/style/StyleQueries.test.ts`.

Notes:
- Port every member in upstream's order, names unchanged (`ROOT`, `DOCUMENT`, `ACTIVITYDIAG_ACTIVITY_ARROW`, …).
  Export a frozen object `StyleQueries` so callers write `StyleQueries.ARROW` as the Java does.
- Static factory methods (if any take a parameter) keep their Java signature.
- The test is generated from the Java, not hand-typed: parse `StyleQueries.java` in the test with a small regex over
  `public static final StyleQuery (\w+) = (\w+)\.add\(([^;]*)\);` (and `of3(...)`) and assert each port constant's
  atom set equals the expansion. A member the regex cannot read is listed and asserted by hand. The test must count
  170 members (or the true count you read; journal it).

## Acceptance
- Given `StyleQueries.java`, when the generated test runs, then every member exists in the port with the same atoms
  and level constraint, and the counts match.

Observability: N/A. Rollback: Reversible.
