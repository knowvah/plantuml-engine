# T1: name the row and sign it

**Context:** decisions D1 to D5. The ruling is in the #229 body (`gh issue view 229`).

**Read:**

- `DIVERGENCES.md`, section "Smetana-backed diagram types": the source table (U-REC, U-CLIP, U-ARROW, U-NS), the "Plus
  two smaller items" paragraph, and the yaml twins paragraph after the row table
- `plans/empty-block-ink/decision-journal.md` row 6 (the counterfactual values)
- `oracle/accepted-divergences.json`: the `authored-utility/cov-testdot` entry, as the pattern
- `planning/next-missions.md`: the `empty-block-ink (ebi)` section and the struck #187 item
- For every mechanism you cite, the source itself: `SmetanaForJson.java:251-252` and `labels__c.java:119-122` under
  `~/git/knowvah/plantuml/src/main/java/`, and `~/git/graphviz/lib/common/shapes.c:3436-3438`

**Write:** `DIVERGENCES.md`, `oracle/accepted-divergences.json`, `planning/next-missions.md`.

**Interface contracts:** none. No later task consumes a data shape from this one.

## Steps

1. **`DIVERGENCES.md` (D1, D3).** Add one paragraph after the yaml twins paragraph. It states:
   - the row `authored:json/empty-nested`, its three empty containers, and the residue 9.375 / 9.901 / 1 / 9
   - that elements, labels, colours and structure equal the jar's
   - node 9.375 / dh 9: the empty-container label item above, three times over. Each empty record solves at 19.75
     in-rank against Smetana's 15. `o` and `a` stack in rank 1, so the root re-centres. With the empty nodes at
     Smetana's 15 × 17 (L), the residue falls to 1.000 / 2.030 / 1 / 1
   - dw 1: U-REC. Emulating Smetana's record size (E) takes dw to 0
   - path: U-ARROW and U-CLIP on top
   - under all three (E+S1+L) 1.000 / 1.078 / 0 / 1 is left. That last 1 px in y was not isolated to a source
   - accepted by the maintainer's ruling of 2026-11-23 (#229) under the 2026-08-09 ruling, signed as
     `authored-json/empty-nested`, with the journal row as its ledger
   Do not edit the row table, its count, or any other paragraph.
2. **`oracle/accepted-divergences.json` (D2).** Append the entry as the last element of `entries`. Edit by hand or with
   a script that leaves every other byte alone: `git diff --stat` must show only added lines, apart from the comma on
   the preceding entry. `reason` quotes the ruling ("this is Smetana vs graphviz/dot again. [...] Record the deltas as
   accepted (Smetana family, ruling 2026-08-09) in DIVERGENCES.md and sign the rows."), then gives the residue, the
   mechanisms, the unexplained 1 px, the measurement date and commit, and the `DIVERGENCES.md` section title.
3. **`planning/next-missions.md`.** Strike follow-on 1 of the `empty-block-ink` section in the file's struck-item form
   (`~~…~~ Done by #229 (empty-nested-signoff, <date>): …`). In the struck #187 item, change "is on #229
   (`needs-ruling`)" to say the row was accepted on 2026-11-23.
4. **Check.** `npx prettier --check oracle/accepted-divergences.json` (Markdown is in `.prettierignore`), then
   `npx vitest run tests/oracle/svg-conformance/emitter.golden.test.ts tests/architecture/divergences-ledger.test.ts tests/oracle/svg-conformance/json-family-positional.test.ts tests/unit/scripts/svg-parity.test.ts`.
   Read the test count: a run that collects nothing exits 0.
5. **Commit:** `docs(divergences): accept the json empty-nested residue`, footer `Refs: #229`.

There is no test to write first: no logic changes, and `emitter.golden.test.ts:102-118` already checks every entry's
shape.

## Acceptance

- Given `DIVERGENCES.md`, when searched for `authored:json/empty-nested`, then one paragraph after the yaml twins
  paragraph names it with 9.375 / 9.901 / 1 / 9, the #229 ruling, and the 1 px that was not isolated.
- Given `DIVERGENCES.md`, when the row table is compared with the base, then it is unchanged and still says 75 rows.
- Given the ledger, when parsed, then it has 38 entries, the last has `match.id` `authored-json/empty-nested` and
  `acceptedBy` `maintainer (ruling 2026-11-23, #229)`, and the first 37 deep-equal the base's.
- Given `planning/next-missions.md`, when searched for `#229`, then no line says it needs a ruling, outside struck text.
- Given the ledger and the paragraph, when read together, then both give the same numbers and mechanisms.

**Observability:** N/A, no new observable operations. **Rollback:** Reversible, revert the commit.
