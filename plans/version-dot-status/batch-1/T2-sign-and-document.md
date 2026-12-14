# T2: sign the row, update `DIVERGENCES.md`

**Decisions:** [D3, D4](../decisions.md). Needs T1's measured score.

## Read first

- `oracle/accepted-divergences.json`: the `comment`, and the `authored-utility/cov-testdot` entry as the form.
- `tests/oracle/svg-conformance/emitter.golden.test.ts:93-160`: the schema and verdict gates.
- `DIVERGENCES.md`: "`version` page prints the port's own environment", "`about`, `authors` and `version` credit the
  TypeScript port", and "Key tools and `testdot` describe plantuml-engine".

## Do

1. **Ledger.** Add one entry beside `cov-testdot`'s, inserted as text so every other byte stays:
   - `match.id`: `authored-utility/cov-version`; `scope`: the same string as `cov-testdot`'s;
   - `acceptedAt`: `2026-11-23`; `acceptedBy`: `maintainer (ruling 2026-11-23, #232)`;
   - `reason`: #182's ruling 1, extended to `version` on 2026-11-23; T1's diff count, weighted score and page size; the
     engine line against the jar's `GraphViz` line (ruling 2); the dropped "Installation seems OK" line (ruling 4); no
     "dot too old" branch (ruling 3); and the older causes the row already had: this port's own values, the MIT edition,
     no JVM block, the port credit.

   Leave the `testdot` entries' `2.12.3` as it is: those reasons are dated measurements.
2. **`DIVERGENCES.md`, the #182 entry.**
   - Category: the ruling of 2026-11-23 (#232) applies rulings 2 to 4 to `version`.
   - Replace the "**`version` is unchanged.**" paragraph with what is true: both pages call one `addDotStatus`, as
     upstream's do (`PSystemVersion.java:175`, `:238`), and `version` keeps its other lines.
   - "The engine's version" paragraph and the table: both pages print it. Write `""<version>""` in the table instead of
     `""2.12.3""`, which a bump makes untrue.
   - "Rows": eight diverge now; add `cov-version` with T1's numbers.
3. **`DIVERGENCES.md`, "`version` page prints the port's own environment".** The Graphviz block no longer takes the
   JavaScript-library arm and carries a version: replace that text with a pointer to the #182 entry. Correct the line
   count against the jar's and the `createShowVersion` citation (java:155-185). Keep the rest, which is still
   platform-forced.
4. **`DIVERGENCES.md`, the credit entry.** It quotes `cov-version`'s score as 120. Give T1's number.
5. Run `npx vitest run tests/oracle/svg-conformance/emitter.golden.test.ts tests/architecture/divergences-ledger.test.ts`
   and read the count.
6. Commit: `docs(version): sign the version page against #182`, footer `Refs: #232`.

## Acceptance

- Given the ledger, when the schema gate runs, then it passes, and the diff against the base adds one entry and changes
  none.
- Given `DIVERGENCES.md`, when searched for `library is used`, then no sentence says that the port prints it.
- Given the #182 entry, when read, then it names `version`, the 2026-11-23 ruling and `cov-version`.

Observability: N/A, no new observable operations. Rollback: Reversible.
