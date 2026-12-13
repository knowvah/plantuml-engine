# Decisions

## From the #229 ruling (2026-11-23)

**D1. `DIVERGENCES.md` names the row in a paragraph, not in the row table.**

- _Context:_ the "Row-level table (75 rows)" holds corpus rows only. Rows named outside it get a paragraph below it
  (the `unknown/` copies, then the four yaml twins). #229 asked for "beside the yaml twins paragraph".
- _Decision:_ add a paragraph directly after the yaml twins paragraph and before the **`@startgit`** one.
- _Consequences:_ the table's count (75) and the "49 of 72 aligned rows" sentence stay true and are not edited.

**D2. "Sign the rows" means one entry in `oracle/accepted-divergences.json`.**

- _Context:_ `planning/roadmap.md` defines an accepted divergence as "named in `DIVERGENCES.md`, and signed in
  `oracle/accepted-divergences.json` where a row needs it". The ruling asks for both halves.
- _Decision:_ append to `entries` an object with exactly the five usual keys:
  - `match.id`: `authored-json/empty-nested`
  - `scope`: names `tests/fixtures/json/empty-nested` and its pin key `authored:json/empty-nested` in
    `oracle/goldens/json-family-positional.json`
  - `acceptedAt`: `2026-11-23`
  - `acceptedBy`: `maintainer (ruling 2026-11-23, #229)`
  - `reason`: quotes the ruling, then gives the residue and the mechanisms
- _Consequences:_ the id follows the `authored-utility/<slug>` precedent. It does not start with `svg-`, so the
  "now conformant" check, which reads corpus surveys, skips it. That is correct: no survey holds this fixture. The
  positional pin keeps the residue from growing.

**D3. State what was measured, including what was not explained.**

- _Context:_ the counterfactuals (E, S1, L) explain the residue except 1 px. Under E+S1+L the `n` node and the canvas
  height are still 1 px short in y, and the empty blocks' `rect/@x` is 97 against 97.5. #229 asked whether that needs a
  mechanism first. The ruling accepted the deltas without asking for one.
- _Decision:_ name `empty-label` (three times over), U-REC, U-ARROW and U-CLIP. Say in both places that the last 1 px
  was not isolated to a source and is accepted by the ruling.
- _Consequences:_ nobody later reads a guess as a finding. Do not label the 1 px U-NS: #229 says that was not shown.

**D4. No code, test or pin change.** The 2026-08-09 ruling forbids chasing a Smetana-specific number. The ceiling in
`json-family-positional.json` already equals the residue.

**D5. Only this row is signed.** The issue names one row.

- _Context:_ `residue.mts --all` prints 30 other non-conformant `authored:` json-family rows at `739c199a7`.
  `DIVERGENCES.md` names none of them, and the largest is `authored:json/nested-arrays` (3.262 / 2.933 / 3 / 0).
- _Decision:_ leave them unsigned. T2 records the list's existence in `planning/next-missions.md` and on #136, whose
  check must decide how such rows count.
- _Consequences:_ no row is accepted without a ruling or a diagnosis of its own.

**D6. No every-engine survey.** No rendered byte can change, because nothing under `src/` changes. The exit check is an
empty `git diff <base> HEAD -- src tests oracle/goldens`, plus all the gates.

**D7. Branch and commits.** Serial, in the main checkout. Squash to one commit on the execution prompt's base, with
`Refs: #229` and not `Closes`.

## Operational readiness

- **Observability:** N/A. No operation is added.
- **Rollback:** Reversible. Revert the squash commit.
- **Scale, on-call:** N/A.
- **Backwards compatibility:** no API, output or data contract changes.

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #229 --branch feature/parity-queue` on 2026-12-13.

- **Plannable, not parked:** the issue is `queue:ready`, without `needs-ruling`. The body carries the maintainer's
  ruling, and GitHub's edit history shows `sseely` made that edit (2026-11-23).
- **D1:** rejected a 76th table row. The json table has no authored rows, and one would change counts that a script
  compares with the corpus pin. Evidence: `DIVERGENCES.md` "Row-level table (75 rows)".
- **D2:** rejected `DIVERGENCES.md` alone, because the ruling says to sign as well. Rejected the id
  `svg-json/empty-nested`: the ledger gate would look it up in `parity-json.json`, where the slug does not exist, so
  the id would claim a survey row there is not. Evidence: `emitter.golden.test.ts:151-156`, and the ten
  `authored-utility/` ids.
- **D3:** rejected diagnosing the 1 px first (the ruling answers that question) and calling it U-NS (no evidence).
- **D5:** rejected signing all 31 authored rows. "The rows" in the ruling refers to an issue that measures one fixture.
- **D6:** rejected the survey of about 20 minutes, which cannot move without a `src/` change.
- **Blast radius, decomposition and stop conditions:** as the README and the batch overviews state them.
